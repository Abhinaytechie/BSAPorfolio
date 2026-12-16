import asyncio
import json
import logging
import os
import random
import re
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from typing import Any, AsyncIterator, Awaitable, Callable, Literal
from urllib.parse import quote

import httpx
from cryptography.fernet import Fernet, InvalidToken

from email_alerts import EmailSender, SMTPEmailSender

logger = logging.getLogger("ai_gateway")

Provider = Literal["groq", "gemini", "openrouter"]
PROVIDERS: tuple[Provider, ...] = ("groq", "gemini", "openrouter")
DEFAULT_FALLBACK_ORDER: tuple[Provider, ...] = ("groq", "gemini", "openrouter")
UNAVAILABLE_MESSAGE = "Our AI assistant is temporarily unavailable. Please try again shortly."

DatabaseRequest = Callable[..., Awaitable[Any]]


class GatewayUnavailable(Exception):
    def __init__(self) -> None:
        super().__init__(UNAVAILABLE_MESSAGE)


class ProviderFailure(Exception):
    def __init__(self, status_code: int | None, reason: str, retry_after: str | None = None):
        super().__init__(reason)
        self.status_code = status_code
        self.reason = reason
        self.retry_after = retry_after


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _parse_retry_after(value: str | None, *, cap: float = 30.0) -> float | None:
    if not value:
        return None
    try:
        return min(cap, max(0.0, float(value)))
    except ValueError:
        try:
            target = parsedate_to_datetime(value)
            if target.tzinfo is None:
                target = target.replace(tzinfo=timezone.utc)
            return min(cap, max(0.0, (target - _now()).total_seconds()))
        except (TypeError, ValueError, OverflowError):
            return None


def _is_open_weight(provider: Provider, model: dict[str, Any]) -> bool:
    if provider == "openrouter":
        return bool(model.get("hugging_face_id"))
    if provider == "groq":
        return bool(re.search(r"(?:llama|qwen|deepseek|gemma|gpt-oss|mistral|mixtral|kimi|phi)", model.get("id", ""), re.I))
    return False


class AIGateway:
    def __init__(
        self,
        database_request: DatabaseRequest,
        *,
        encryption_key: str | None = None,
        email_sender: EmailSender | None = None,
        dashboard_url: str | None = None,
        alert_cooldown_seconds: int | str | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
        retry_limit: int = 2,
        retry_base_seconds: float = 0.25,
    ) -> None:
        self.db = database_request
        self.fernet = Fernet(encryption_key.encode()) if encryption_key else None
        self.email_sender = email_sender if email_sender is not None else SMTPEmailSender()
        self.dashboard_url = dashboard_url or os.getenv("AI_ADMIN_DASHBOARD_URL", "")
        raw_cooldown = alert_cooldown_seconds
        if raw_cooldown is None:
            raw_cooldown = os.getenv("AI_ALERT_COOLDOWN_SECONDS", "1800")
        try:
            self.alert_cooldown_seconds = max(0, min(86400, int(raw_cooldown)))
        except (TypeError, ValueError):
            logger.warning("Invalid AI alert cooldown; using 1800 seconds.")
            self.alert_cooldown_seconds = 1800
        self.transport = transport
        self.retry_limit = retry_limit
        self.retry_base_seconds = retry_base_seconds
        self.circuits: dict[str, tuple[int, datetime]] = {}
        self.local_outage_open = False

    def encrypt_key(self, value: str) -> str:
        if not self.fernet:
            raise RuntimeError("AI_CONFIG_ENCRYPTION_KEY is not configured.")
        return self.fernet.encrypt(value.encode()).decode()

    def decrypt_key(self, value: str) -> str:
        if not self.fernet:
            raise RuntimeError("AI_CONFIG_ENCRYPTION_KEY is not configured.")
        try:
            return self.fernet.decrypt(value.encode()).decode()
        except InvalidToken as exc:
            logger.error("Could not decrypt a stored AI provider key; verify the encryption key.")
            raise RuntimeError("Stored provider key could not be decrypted.") from exc

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        body: dict[str, Any] | None = None,
        prefer: str | None = None,
    ) -> Any:
        return await self.db(method, path, params=params, json=body, prefer=prefer)

    async def settings(self) -> dict[str, Any]:
        rows = await self._request(
            "GET",
            "/rest/v1/ai_gateway_settings",
            params={"id": "eq.global", "select": "*"},
        )
        if not rows:
            raise RuntimeError("AI gateway settings have not been initialized.")
        return rows[0]

    async def agent_config(self, agent: str) -> dict[str, Any]:
        rows = await self._request(
            "GET",
            "/rest/v1/ai_agent_configs",
            params={"agent_key": f"eq.{agent}", "select": "*"},
        )
        if not rows or not rows[0].get("enabled", True):
            raise RuntimeError("AI agent is not configured or enabled.")
        return rows[0]

    async def keys(self, provider: Provider | None = None, *, include_disabled: bool = False) -> list[dict[str, Any]]:
        params: dict[str, Any] = {
            "select": "id,provider,label,key_ciphertext,key_hint,enabled,key_status,cooldown_until,last_used_at,last_error_code,created_at",
            "order": "last_used_at.asc.nullsfirst,created_at.asc",
        }
        if provider:
            params["provider"] = f"eq.{provider}"
        if not include_disabled:
            params["enabled"] = "eq.true"
        rows = await self._request("GET", "/rest/v1/ai_provider_keys", params=params)
        return rows or []

    @staticmethod
    def _catalog_payload(response: httpx.Response, field: str) -> list[dict[str, Any]]:
        try:
            data = response.json()
        except ValueError as exc:
            raise httpx.DecodingError("Provider returned invalid model catalog JSON.", request=response.request) from exc
        models = data.get(field) if isinstance(data, dict) else None
        if not isinstance(models, list):
            raise httpx.DecodingError("Provider returned an invalid model catalog.", request=response.request)
        return [model for model in models if isinstance(model, dict)]

    async def provider_models(self, provider: Provider, api_key: str) -> list[dict[str, Any]]:
        timeout = httpx.Timeout(20.0, connect=5.0)
        async with httpx.AsyncClient(timeout=timeout, transport=self.transport) as client:
            if provider == "gemini":
                response = await client.get(
                    "https://generativelanguage.googleapis.com/v1beta/models",
                    headers={"x-goog-api-key": api_key},
                    params={"pageSize": 1000},
                )
                response.raise_for_status()
                models = self._catalog_payload(response, "models")
                available = [
                    {
                        "id": model.get("name", "").removeprefix("models/"),
                        "name": model.get("displayName") or model.get("name", ""),
                        "open_weight": False,
                    }
                    for model in models
                    if "generateContent" in model.get("supportedGenerationMethods", [])
                    and model.get("name")
                ]
            else:
                base_url = (
                    "https://api.groq.com/openai/v1/models"
                    if provider == "groq"
                    else "https://openrouter.ai/api/v1/models"
                )
                response = await client.get(
                    base_url,
                    headers={"Authorization": f"Bearer {api_key}"},
                )
                response.raise_for_status()
                available = [
                    {
                        "id": model.get("id", ""),
                        "name": model.get("name") or model.get("id", ""),
                        "open_weight": _is_open_weight(provider, model),
                    }
                    for model in self._catalog_payload(response, "data")
                    if model.get("id")
                ]
                available = [
                    model for model in available
                    if provider == "gemini" or model["open_weight"]
                ]
        return available

    async def validate_key(self, provider: Provider, api_key: str) -> list[dict[str, Any]]:
        if not api_key or len(api_key) > 4096:
            raise ValueError("Enter a valid provider API key.")
        try:
            models = await self.provider_models(provider, api_key)
        except httpx.HTTPStatusError as exc:
            status = exc.response.status_code
            raise ValueError(f"{provider.title()} rejected this API key (HTTP {status}).") from exc
        except httpx.HTTPError as exc:
            raise ValueError(f"Could not validate the {provider.title()} API key due to a network error.") from exc
        if not models:
            raise ValueError(f"The key is valid, but no supported models are available for {provider.title()}.")
        return models

    async def validate_model(self, provider: Provider, model_id: str) -> None:
        await self.validate_models(provider, [model_id])

    async def validate_models(self, provider: Provider, model_ids: list[str]) -> None:
        missing = set(model_ids)
        active_keys = await self.keys(provider)
        for key in active_keys:
            if key.get("key_status") == "invalid":
                continue
            try:
                available = await self.provider_models(provider, self.decrypt_key(key["key_ciphertext"]))
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code == 401:
                    await self._write_key_health(key, "invalid", 401)
                continue
            except (httpx.HTTPError, RuntimeError):
                continue
            available_ids = {model["id"] for model in available}
            missing.difference_update(available_ids)
            if not missing:
                return
        if missing:
            missing_list = ", ".join(sorted(missing))
            raise ValueError(
                f"Model(s) '{missing_list}' are not currently available from {provider.title()} using an active key."
            )

    def _provider_order(self, settings: dict[str, Any], agent: dict[str, Any]) -> list[Provider]:
        primary = agent.get("preferred_provider") or settings["primary_provider"]
        configured_order = settings.get("fallback_priority") or list(DEFAULT_FALLBACK_ORDER)
        return [primary, *(provider for provider in configured_order if provider != primary)]

    def _models_for(self, provider: Provider, settings: dict[str, Any], agent: dict[str, Any]) -> list[str]:
        overrides = agent.get("model_overrides") or {}
        configured = overrides.get(provider) or (settings.get("model_ids") or {}).get(provider) or []
        if isinstance(configured, str):
            configured = [configured]
        return [model.strip() for model in configured if isinstance(model, str) and model.strip()]

    async def _route_candidates(
        self,
        settings: dict[str, Any],
        agent: dict[str, Any],
        failures: list[dict[str, str]],
    ) -> list[tuple[int, Provider, str, dict[str, Any]]]:
        candidates: list[tuple[int, Provider, str, dict[str, Any]]] = []
        for fallback_index, provider in enumerate(self._provider_order(settings, agent)):
            models = self._models_for(provider, settings, agent)
            if not models:
                failures.append({"provider": provider, "reason": "no_model_configured"})
                continue
            if self._is_circuit_open(provider):
                failures.append({"provider": provider, "reason": "circuit_open"})
                continue
            try:
                provider_keys = await self.keys(provider)
            except Exception:
                logger.exception("Could not load active keys for provider %s.", provider)
                failures.append({"provider": provider, "reason": "key_configuration_unavailable"})
                continue
            available_keys = []
            for key in provider_keys:
                if key.get("key_status") == "invalid":
                    continue
                cooldown_until = key.get("cooldown_until")
                if cooldown_until:
                    try:
                        if datetime.fromisoformat(cooldown_until.replace("Z", "+00:00")) > _now():
                            continue
                    except ValueError:
                        pass
                available_keys.append(key)
            if not available_keys:
                failures.append({"provider": provider, "reason": "no_eligible_key"})
                continue
            for model in models:
                candidates.extend(
                    (fallback_index, provider, model, key) for key in available_keys
                )
        return candidates

    def _is_circuit_open(self, provider: Provider) -> bool:
        circuit = self.circuits.get(provider)
        if not circuit:
            return False
        failures, until = circuit
        if until <= _now():
            self.circuits.pop(provider, None)
            return False
        return failures >= 3

    def _record_provider_success(self, provider: Provider) -> None:
        self.circuits.pop(provider, None)

    def _record_provider_failure(self, provider: Provider) -> None:
        failures, _ = self.circuits.get(provider, (0, _now()))
        failures += 1
        cooldown = 30 if failures >= 3 else 0
        self.circuits[provider] = (failures, _now() + timedelta(seconds=cooldown))

    async def _sleep_before_retry(self, attempt: int, retry_after: str | None) -> None:
        requested = _parse_retry_after(retry_after)
        delay = requested if requested is not None else self.retry_base_seconds * (2 ** attempt)
        if delay:
            await asyncio.sleep(delay * random.uniform(0.8, 1.2))

    def _openai_payload(self, model: str, agent: dict[str, Any], history: list[dict[str, Any]], user_input: str, stream: bool) -> dict[str, Any]:
        messages = [{"role": "system", "content": agent["system_prompt"]}]
        messages.extend(history)
        messages.append({"role": "user", "content": user_input})
        body: dict[str, Any] = {"model": model, "messages": messages, "stream": stream}
        tools = agent.get("tools") or []
        if tools:
            body["tools"] = tools
            body["tool_choice"] = "auto"
        return body

    def _gemini_payload(self, agent: dict[str, Any], history: list[dict[str, Any]], user_input: str) -> dict[str, Any]:
        contents: list[dict[str, Any]] = []
        for message in [*history, {"role": "user", "content": user_input}]:
            if message["role"] == "tool":
                try:
                    tool_result = json.loads(message["content"])
                except (json.JSONDecodeError, TypeError):
                    tool_result = {"result": message["content"]}
                contents.append({
                    "role": "user",
                    "parts": [{
                        "functionResponse": {
                            "name": message.get("name") or message.get("tool_call_id") or "tool",
                            "response": tool_result if isinstance(tool_result, dict) else {"result": tool_result},
                        },
                    }],
                })
                continue
            role = "model" if message["role"] == "assistant" else "user"
            parts: list[dict[str, Any]] = []
            if message["content"]:
                parts.append({"text": message["content"]})
            if message["role"] == "assistant":
                for tool_call in message.get("tool_calls") or []:
                    function = tool_call.get("function", {})
                    if function.get("name"):
                        arguments = function.get("arguments", {})
                        if isinstance(arguments, str):
                            try:
                                arguments = json.loads(arguments)
                            except json.JSONDecodeError:
                                arguments = {"input": arguments}
                        parts.append({
                            "functionCall": {
                                "name": function["name"],
                                "args": arguments if isinstance(arguments, dict) else {"input": arguments},
                            },
                        })
            if parts:
                contents.append({"role": role, "parts": parts})
        payload: dict[str, Any] = {
            "systemInstruction": {"parts": [{"text": agent["system_prompt"]}]},
            "contents": contents,
        }
        tools = agent.get("tools") or []
        if tools:
            declarations = []
            for tool in tools:
                function = tool.get("function", {})
                if function.get("name"):
                    declarations.append({
                        "name": function["name"],
                        "description": function.get("description", ""),
                        "parameters": function.get("parameters", {"type": "object", "properties": {}}),
                    })
            if declarations:
                payload["tools"] = [{"functionDeclarations": declarations}]
        return payload

    async def _provider_request(
        self,
        provider: Provider,
        model: str,
        api_key: str,
        agent: dict[str, Any],
        history: list[dict[str, Any]],
        user_input: str,
    ) -> dict[str, Any]:
        timeout = httpx.Timeout(35.0, connect=5.0)
        if provider == "gemini":
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{quote(model, safe='-_.')}:generateContent"
            headers: dict[str, str] = {"x-goog-api-key": api_key}
            params: dict[str, str] = {}
            body = self._gemini_payload(agent, history, user_input)
        else:
            url = (
                "https://api.groq.com/openai/v1/chat/completions"
                if provider == "groq"
                else "https://openrouter.ai/api/v1/chat/completions"
            )
            headers = {"Authorization": f"Bearer {api_key}"}
            params = {}
            body = self._openai_payload(model, agent, history, user_input, False)

        async with httpx.AsyncClient(timeout=timeout, transport=self.transport) as client:
            for attempt in range(self.retry_limit + 1):
                try:
                    response = await client.post(url, headers=headers, params=params, json=body)
                    if response.status_code >= 400:
                        reason = self._failure_reason(response.status_code)
                        retry_after = response.headers.get("Retry-After")
                        if response.status_code in {429, 500, 502, 503, 504} and attempt < self.retry_limit:
                            await self._sleep_before_retry(attempt, retry_after)
                            continue
                        raise ProviderFailure(response.status_code, reason, retry_after)
                    data = response.json()
                    if provider == "gemini":
                        candidate = (data.get("candidates") or [{}])[0]
                        parts = candidate.get("content", {}).get("parts", [])
                        text = "".join(part.get("text", "") for part in parts if isinstance(part.get("text"), str))
                        tool_calls = [
                            {"name": part["functionCall"]["name"], "arguments": part["functionCall"].get("args", {})}
                            for part in parts if part.get("functionCall", {}).get("name")
                        ]
                        usage = data.get("usageMetadata", {})
                        usage_data = {"input_tokens": usage.get("promptTokenCount"), "output_tokens": usage.get("candidatesTokenCount")}
                    else:
                        choice = (data.get("choices") or [{}])[0]
                        message = choice.get("message", {})
                        text = message.get("content") or ""
                        tool_calls = [
                            {"id": call.get("id"), "name": call.get("function", {}).get("name"), "arguments": call.get("function", {}).get("arguments", "{}")}
                            for call in message.get("tool_calls", [])
                        ]
                        usage = data.get("usage", {})
                        usage_data = {"input_tokens": usage.get("prompt_tokens"), "output_tokens": usage.get("completion_tokens")}
                    if not text and not tool_calls:
                        raise ProviderFailure(None, "empty_provider_response")
                    return {"text": text, "tool_calls": tool_calls, "usage": usage_data}
                except ProviderFailure:
                    raise
                except httpx.TimeoutException as exc:
                    if attempt < self.retry_limit:
                        await self._sleep_before_retry(attempt, None)
                        continue
                    raise ProviderFailure(None, "network_timeout") from exc
                except httpx.NetworkError as exc:
                    if attempt < self.retry_limit:
                        await self._sleep_before_retry(attempt, None)
                        continue
                    raise ProviderFailure(None, "network_error") from exc
                except (ValueError, KeyError, IndexError, TypeError) as exc:
                    raise ProviderFailure(None, "invalid_provider_response") from exc
        raise ProviderFailure(None, "retry_limit_exceeded")

    async def _stream_provider(
        self,
        provider: Provider,
        model: str,
        api_key: str,
        agent: dict[str, Any],
        history: list[dict[str, Any]],
        user_input: str,
    ) -> AsyncIterator[dict[str, Any]]:
        timeout = httpx.Timeout(45.0, connect=5.0)
        if provider == "gemini":
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{quote(model, safe='-_.')}:streamGenerateContent"
            headers: dict[str, str] = {"x-goog-api-key": api_key}
            params = {"alt": "sse"}
            body = self._gemini_payload(agent, history, user_input)
        else:
            url = (
                "https://api.groq.com/openai/v1/chat/completions"
                if provider == "groq"
                else "https://openrouter.ai/api/v1/chat/completions"
            )
            headers = {"Authorization": f"Bearer {api_key}"}
            params = {}
            body = self._openai_payload(model, agent, history, user_input, True)

        for attempt in range(self.retry_limit + 1):
            emitted = False
            try:
                async with httpx.AsyncClient(timeout=timeout, transport=self.transport) as client:
                    async with client.stream("POST", url, headers=headers, params=params, json=body) as response:
                        if response.status_code >= 400:
                            retry_after = response.headers.get("Retry-After")
                            if response.status_code in {429, 500, 502, 503, 504} and attempt < self.retry_limit:
                                await self._sleep_before_retry(attempt, retry_after)
                                continue
                            raise ProviderFailure(response.status_code, self._failure_reason(response.status_code), retry_after)

                        tool_calls: dict[int, dict[str, Any]] = {}
                        usage: dict[str, Any] = {}
                        async for line in response.aiter_lines():
                            if not line.startswith("data:"):
                                continue
                            raw = line[5:].strip()
                            if not raw or raw == "[DONE]":
                                continue
                            try:
                                chunk = json.loads(raw)
                            except json.JSONDecodeError:
                                continue
                            text = ""
                            if provider == "gemini":
                                for part in (chunk.get("candidates") or [{}])[0].get("content", {}).get("parts", []):
                                    if isinstance(part.get("text"), str):
                                        text += part["text"]
                                    function_call = part.get("functionCall")
                                    if function_call and function_call.get("name"):
                                        index = len(tool_calls)
                                        tool_calls[index] = {
                                            "name": function_call["name"],
                                            "arguments": function_call.get("args", {}),
                                        }
                                usage_meta = chunk.get("usageMetadata", {})
                                usage = {
                                    "input_tokens": usage_meta.get("promptTokenCount"),
                                    "output_tokens": usage_meta.get("candidatesTokenCount"),
                                }
                            else:
                                choices = chunk.get("choices") or []
                                if choices:
                                    delta = choices[0].get("delta", {})
                                    text = delta.get("content") or ""
                                    for call in delta.get("tool_calls", []):
                                        index = call.get("index", 0)
                                        current = tool_calls.setdefault(index, {"id": "", "name": "", "arguments": ""})
                                        current["id"] += call.get("id") or ""
                                        function = call.get("function", {})
                                        current["name"] += function.get("name") or ""
                                        current["arguments"] += function.get("arguments") or ""
                                chunk_usage = chunk.get("usage", {})
                                usage = {
                                    "input_tokens": chunk_usage.get("prompt_tokens"),
                                    "output_tokens": chunk_usage.get("completion_tokens"),
                                }
                            if text:
                                emitted = True
                                yield {"event": "delta", "text": text}
                        if not emitted and not tool_calls:
                            raise ProviderFailure(None, "empty_provider_response")
                        yield {
                            "event": "complete",
                            "usage": usage,
                            "tool_calls": list(tool_calls.values()),
                        }
                        return
            except ProviderFailure as exc:
                if exc.status_code in {429, 500, 502, 503, 504} and attempt < self.retry_limit and not emitted:
                    await self._sleep_before_retry(attempt, exc.retry_after)
                    continue
                raise
            except httpx.TimeoutException as exc:
                if attempt < self.retry_limit and not emitted:
                    await self._sleep_before_retry(attempt, None)
                    continue
                raise ProviderFailure(None, "network_timeout") from exc
            except httpx.NetworkError as exc:
                if attempt < self.retry_limit and not emitted:
                    await self._sleep_before_retry(attempt, None)
                    continue
                raise ProviderFailure(None, "network_error") from exc
        raise ProviderFailure(None, "retry_limit_exceeded")

    @staticmethod
    def _sse(event: str, data: dict[str, Any]) -> str:
        return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"

    async def stream(
        self,
        *,
        agent_name: str,
        history: list[dict[str, Any]],
        user_input: str,
    ) -> AsyncIterator[str]:
        failures: list[dict[str, str]] = []
        try:
            settings = await self.settings()
            agent = await self.agent_config(agent_name)
        except Exception:
            logger.exception("AI gateway stream configuration could not be loaded.")
            await self._notify_outage([{"provider": "gateway", "reason": "configuration_unavailable"}])
            yield self._sse("error", {"message": UNAVAILABLE_MESSAGE})
            return
        if not agent.get("streaming", True):
            try:
                result = await self.chat(agent_name=agent_name, history=history, user_input=user_input)
            except GatewayUnavailable:
                yield self._sse("error", {"message": UNAVAILABLE_MESSAGE})
                return
            if result["text"]:
                yield self._sse("delta", {"text": result["text"]})
            yield self._sse("complete", {"provider": result["provider"], "model": result["model"], "tool_calls": result["tool_calls"]})
            return

        candidates = await self._route_candidates(settings, agent, failures)
        unavailable_keys: set[str] = set()
        for fallback_index, provider, model, key in candidates:
            if str(key["id"]) in unavailable_keys:
                continue
            await self._set_key_used(key)
            started = _now()
            output_started = False
            try:
                events = self._stream_provider(
                    provider, model, self.decrypt_key(key["key_ciphertext"]), agent, history, user_input
                )
                async for event in events:
                    if event["event"] == "delta":
                        output_started = True
                        yield self._sse("delta", {"text": event["text"]})
                    elif event["event"] == "complete":
                        duration = int((_now() - started).total_seconds() * 1000)
                        await self._write_key_health(key, "active", None)
                        self._record_provider_success(provider)
                        await self._log_attempt(
                            provider, model, key, "success", None, duration,
                            agent=agent_name, fallback_index=fallback_index, usage=event.get("usage"),
                        )
                        await self._notify_recovery()
                        yield self._sse(
                            "complete",
                            {"provider": provider, "model": model, "tool_calls": event.get("tool_calls", [])},
                        )
                        return
            except ProviderFailure as exc:
                duration = int((_now() - started).total_seconds() * 1000)
                failures.append({"provider": provider, "reason": exc.reason})
                if exc.status_code == 401:
                    unavailable_keys.add(str(key["id"]))
                    await self._write_key_health(key, "invalid", exc.status_code)
                elif exc.status_code in {402, 403, 429}:
                    unavailable_keys.add(str(key["id"]))
                    cooldown = _parse_retry_after(exc.retry_after, cap=3600)
                    if cooldown is None:
                        cooldown = 300 if exc.status_code in {402, 403} else 60
                    await self._write_key_health(key, "active", exc.status_code, int(cooldown))
                else:
                    await self._write_key_health(key, "active", exc.status_code)
                if exc.status_code is None or exc.status_code in {500, 502, 503, 504}:
                    self._record_provider_failure(provider)
                await self._log_attempt(
                    provider, model, key, "failed", exc.reason, duration,
                    agent=agent_name, fallback_index=fallback_index,
                )
                if output_started:
                    yield self._sse("reset", {})
            except Exception:
                duration = int((_now() - started).total_seconds() * 1000)
                logger.exception("Unexpected AI gateway streaming failure for %s.", provider)
                failures.append({"provider": provider, "reason": "gateway_stream_error"})
                await self._log_attempt(
                    provider, model, key, "failed", "gateway_stream_error", duration,
                    agent=agent_name, fallback_index=fallback_index,
                )
                if output_started:
                    yield self._sse("reset", {})

        if not candidates:
            failures.append({"provider": "gateway", "reason": "no_eligible_configured_key_and_model"})
        await self._notify_outage(failures or [{"provider": "gateway", "reason": "all_providers_failed"}])
        yield self._sse("error", {"message": UNAVAILABLE_MESSAGE})

    @staticmethod
    def _failure_reason(status: int) -> str:
        return {
            400: "invalid_request_or_model",
            401: "invalid_credentials",
            402: "billing_or_credits",
            403: "permission_denied",
            429: "rate_limited",
            500: "provider_server_error",
            502: "provider_bad_gateway",
            503: "provider_unavailable",
            504: "provider_timeout",
        }.get(status, f"provider_http_{status}")

    async def _write_key_health(self, key: dict[str, Any], status: str, code: int | None, cooldown: int = 0) -> None:
        fields: dict[str, Any] = {"key_status": status, "last_error_code": code}
        if cooldown:
            fields["cooldown_until"] = (_now() + timedelta(seconds=cooldown)).isoformat()
        elif status == "active":
            fields["cooldown_until"] = None
        try:
            await self._request(
                "PATCH",
                "/rest/v1/ai_provider_keys",
                params={"id": f"eq.{key['id']}"},
                body=fields,
            )
        except Exception:
            logger.exception("Could not update provider key health for key id %s.", key.get("id"))

    async def _log_attempt(
        self,
        provider: Provider,
        model: str,
        key: dict[str, Any] | None,
        status: str,
        reason: str | None,
        duration_ms: int,
        *,
        agent: str,
        fallback_index: int,
        usage: dict[str, Any] | None = None,
    ) -> None:
        entry = {
            "agent_key": agent,
            "provider": provider,
            "model_id": model,
            "key_id": key.get("id") if key else None,
            "status": status,
            "failure_reason": reason,
            "duration_ms": duration_ms,
            "fallback_index": fallback_index,
            "input_tokens": (usage or {}).get("input_tokens"),
            "output_tokens": (usage or {}).get("output_tokens"),
        }
        try:
            await self._request("POST", "/rest/v1/ai_gateway_usage", body=entry, prefer="return=minimal")
            if status != "success":
                await self._request("POST", "/rest/v1/ai_gateway_fallback_history", body=entry, prefer="return=minimal")
        except Exception:
            logger.exception("Could not persist AI gateway usage or fallback history.")

    async def _set_key_used(self, key: dict[str, Any]) -> None:
        try:
            await self._request(
                "PATCH",
                "/rest/v1/ai_provider_keys",
                params={"id": f"eq.{key['id']}"},
                body={"last_used_at": _now().isoformat()},
            )
        except Exception:
            logger.exception("Could not update last-used time for provider key id %s.", key.get("id"))

    async def _notify_outage(self, failures: list[dict[str, str]]) -> None:
        self.local_outage_open = True
        try:
            claimed = await self._request(
                "POST",
                "/rest/v1/rpc/claim_ai_gateway_outage_alert",
                body={
                    "p_failure_details": failures,
                    "p_cooldown_seconds": self.alert_cooldown_seconds,
                },
            )
            should_send = claimed is True or (isinstance(claimed, list) and bool(claimed) and claimed[0] is True)
        except Exception:
            logger.exception("Could not claim the AI outage alert.")
            should_send = False
        if not should_send:
            return
        timestamp = _now().isoformat()
        provider_names = {"groq": "Groq", "gemini": "Google Gemini", "openrouter": "OpenRouter", "gateway": "AI gateway"}
        details = "\n".join(
            f"- {provider_names.get(entry['provider'], entry['provider'])}: {entry['reason']}"
            for entry in failures
        )
        link = self.dashboard_url or "the Creator Hub admin dashboard"
        await self._send_email(
            "AI gateway outage",
            f"The AI gateway could not complete a request at {timestamp}.\n\nAffected providers and failures:\n{details}\n\nAdmin dashboard: {link}",
        )

    async def _notify_recovery(self) -> None:
        try:
            resolved = await self._request("POST", "/rest/v1/rpc/resolve_ai_gateway_outage")
            should_send = resolved is True or (isinstance(resolved, list) and bool(resolved) and resolved[0] is True)
        except Exception:
            logger.exception("Could not resolve the AI outage alert.")
            should_send = self.local_outage_open
        self.local_outage_open = False
        if should_send:
            await self._send_email(
                "AI gateway service recovered",
                f"The AI gateway completed a request successfully at {_now().isoformat()}.\n\nAdmin dashboard: {self.dashboard_url or 'the Creator Hub admin dashboard'}",
            )

    async def _send_email(self, subject: str, text: str) -> bool:
        try:
            return await self.email_sender.send(subject, text)
        except Exception as exc:
            logger.warning("Email alert sender failed (%s).", type(exc).__name__)
            return False

    async def send_test_email(self) -> bool:
        text = (
            f"This is a test alert from the Creator Hub AI gateway at {_now().isoformat()}.\n\n"
            f"Admin dashboard: {self.dashboard_url or 'the Creator Hub admin dashboard'}"
        )
        return await self._send_email("Creator Hub AI gateway test email", text)

    async def chat(
        self,
        *,
        agent_name: str,
        history: list[dict[str, Any]],
        user_input: str,
    ) -> dict[str, Any]:
        failures: list[dict[str, str]] = []
        try:
            settings = await self.settings()
            agent = await self.agent_config(agent_name)
        except Exception:
            logger.exception("AI gateway configuration could not be loaded.")
            await self._notify_outage([{"provider": "gateway", "reason": "configuration_unavailable"}])
            raise GatewayUnavailable from None

        candidates = await self._route_candidates(settings, agent, failures)
        unavailable_keys: set[str] = set()
        for fallback_index, provider, model, key in candidates:
            if str(key["id"]) in unavailable_keys:
                continue
            await self._set_key_used(key)
            started = _now()
            try:
                response = await self._provider_request(
                    provider, model, self.decrypt_key(key["key_ciphertext"]), agent, history, user_input
                )
                duration = int((_now() - started).total_seconds() * 1000)
                await self._write_key_health(key, "active", None)
                self._record_provider_success(provider)
                await self._log_attempt(
                    provider, model, key, "success", None, duration,
                    agent=agent_name, fallback_index=fallback_index, usage=response.get("usage"),
                )
                await self._notify_recovery()
                return {"text": response["text"], "tool_calls": response["tool_calls"], "provider": provider, "model": model}
            except ProviderFailure as exc:
                duration = int((_now() - started).total_seconds() * 1000)
                failures.append({"provider": provider, "reason": exc.reason})
                if exc.status_code == 401:
                    unavailable_keys.add(str(key["id"]))
                    await self._write_key_health(key, "invalid", exc.status_code)
                elif exc.status_code in {402, 403, 429}:
                    unavailable_keys.add(str(key["id"]))
                    cooldown = _parse_retry_after(exc.retry_after, cap=3600)
                    if cooldown is None:
                        cooldown = 300 if exc.status_code in {402, 403} else 60
                    await self._write_key_health(key, "active", exc.status_code, int(cooldown))
                else:
                    await self._write_key_health(key, "active", exc.status_code)
                if exc.status_code is None or exc.status_code in {500, 502, 503, 504}:
                    self._record_provider_failure(provider)
                await self._log_attempt(
                    provider, model, key, "failed", exc.reason, duration,
                    agent=agent_name, fallback_index=fallback_index,
                )
            except Exception:
                duration = int((_now() - started).total_seconds() * 1000)
                logger.exception("Unexpected AI gateway request failure for %s.", provider)
                failures.append({"provider": provider, "reason": "gateway_request_error"})
                await self._log_attempt(
                    provider, model, key, "failed", "gateway_request_error", duration,
                    agent=agent_name, fallback_index=fallback_index,
                )

        if not candidates:
            failures.append({"provider": "gateway", "reason": "no_eligible_configured_key_and_model"})
        await self._notify_outage(failures or [{"provider": "gateway", "reason": "all_providers_failed"}])
        raise GatewayUnavailable

