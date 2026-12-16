from datetime import datetime, timezone
import os
import re
import logging
from typing import Any, Literal
from uuid import uuid4

import httpx
from dotenv import load_dotenv
import jwt
from jwt import PyJWKClient
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr, Field, HttpUrl, SecretStr

from ai_gateway import AIGateway, DEFAULT_FALLBACK_ORDER, GatewayUnavailable, PROVIDERS, Provider
from email_alerts import SMTPEmailSender

logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
logger = logging.getLogger("creator_hub_api")
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "bbsabhinaywork@gmail.com").lower()
FIREBASE_PROJECT_ID = os.environ.get("FIREBASE_PROJECT_ID", "")
if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in the API environment.")
firebase_signing_keys = PyJWKClient("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")

app = FastAPI(title="Creator Hub API", version="1.0.0")
origins = [item.strip() for item in os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",") if item.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])


class ItemInput(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=1000)
    price: str = Field(default="", max_length=100)
    image: str = Field(default="", max_length=2000)
    url: HttpUrl
    type: Literal["Product", "Free", "Service", "Content"]
    hidden: bool = False
    featured: bool = False


class ReorderInput(BaseModel):
    ids: list[str]


class QuestionInput(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    question: str = Field(min_length=1, max_length=3000)


class InquiryInput(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    subject: str = Field(default="", max_length=160)
    message: str = Field(min_length=1, max_length=3000)


class AIHistoryMessage(BaseModel):
    role: Literal["user", "assistant", "tool"]
    content: str = Field(max_length=4000)
    name: str | None = Field(default=None, max_length=100)
    tool_call_id: str | None = Field(default=None, max_length=200)
    tool_calls: list[dict[str, Any]] | None = None


class AIChatInput(BaseModel):
    agent: Literal["portfolio-assistant"] = "portfolio-assistant"
    history: list[AIHistoryMessage] = Field(default_factory=list, max_length=30)
    user_input: str = Field(min_length=1, max_length=4000)


class AIProviderKeyInput(BaseModel):
    provider: Provider
    label: str = Field(min_length=1, max_length=80)
    api_key: SecretStr


class AIProviderKeyReplacement(BaseModel):
    api_key: SecretStr
    label: str | None = Field(default=None, min_length=1, max_length=80)


class AIProviderKeyUpdate(BaseModel):
    enabled: bool | None = None
    label: str | None = Field(default=None, min_length=1, max_length=80)


class AIGatewayConfigInput(BaseModel):
    primary_provider: Provider
    fallback_priority: list[Provider] = Field(min_length=3, max_length=3)
    model_ids: dict[Provider, list[str]] = Field(default_factory=dict)
    agent_preferred_provider: Provider | None = None
    agent_model_overrides: dict[Provider, list[str]] = Field(default_factory=dict)
    agent_system_prompt: str = Field(min_length=1, max_length=20000)
    agent_tools: list[dict[str, Any]] = Field(default_factory=list, max_length=20)
    agent_streaming: bool = True


async def supabase_request(method: str, path: str, *, token: str | None = None, params=None, json=None, prefer=None, service_role: bool = False):
    request_key = SUPABASE_SERVICE_ROLE_KEY if service_role else SUPABASE_KEY
    if service_role and not request_key:
        raise HTTPException(503, "AI gateway database access is not configured.")
    headers = {"apikey": request_key, "Authorization": f"Bearer {token or request_key}"}
    if json is not None:
        headers["Content-Type"] = "application/json"
    if prefer:
        headers["Prefer"] = prefer
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.request(method, f"{SUPABASE_URL}{path}", headers=headers, params=params, json=json)
    if response.is_error:
        detail = "Supabase request failed"
        try:
            detail = response.json().get("message", detail)
        except ValueError:
            pass
        raise HTTPException(response.status_code if response.status_code < 500 else 502, detail)
    if not response.content:
        return None
    return response.json()


async def ai_database_request(method: str, path: str, *, params=None, json=None, prefer=None):
    return await supabase_request(method, path, params=params, json=json, prefer=prefer, service_role=True)


notification_email_sender = SMTPEmailSender()
ai_gateway = AIGateway(
    ai_database_request,
    encryption_key=os.environ.get("AI_CONFIG_ENCRYPTION_KEY"),
    email_sender=notification_email_sender,
    dashboard_url=os.environ.get("AI_ADMIN_DASHBOARD_URL"),
    alert_cooldown_seconds=os.environ.get("AI_ALERT_COOLDOWN_SECONDS"),
)


async def current_admin(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Sign in with the owner account to continue.")
    claims = verify_firebase_token(authorization.split(" ", 1)[1])
    if not is_admin_claims(claims):
        raise HTTPException(403, "Sign in with the approved Firebase Google account to manage Creator Hub.")
    return {"token": authorization.split(" ", 1)[1], "email": ADMIN_EMAIL}


def verify_firebase_token(token: str) -> dict:
    if not FIREBASE_PROJECT_ID:
        raise HTTPException(503, "Set FIREBASE_PROJECT_ID in the API environment.")
    try:
        signing_key = firebase_signing_keys.get_signing_key_from_jwt(token)
        return jwt.decode(token, signing_key.key, algorithms=["RS256"], audience=FIREBASE_PROJECT_ID, issuer=f"https://securetoken.google.com/{FIREBASE_PROJECT_ID}", options={"require": ["exp", "iat", "sub"]})
    except Exception as exc:
        raise HTTPException(401, "Firebase sign-in is invalid or expired.") from exc


def is_admin_claims(claims: dict) -> bool:
    return (
        (claims.get("email") or "").lower() == ADMIN_EMAIL
        and claims.get("email_verified") is True
        and claims.get("firebase", {}).get("sign_in_provider") == "google.com"
    )


def map_item(row: dict) -> dict:
    return {"id": row["id"], "title": row["title"], "description": row["description"], "price": row["price"], "image": row["image"], "url": row["url"], "type": row["type"], "hidden": row["hidden"], "featured": row["featured"], "clicks": row["click_count"], "order": row["sort_order"]}


@app.get("/api/health")
async def health():
    return {"ok": True}


@app.get("/api/items")
async def list_items(authorization: str | None = Header(default=None)):
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        candidate = authorization.split(" ", 1)[1]
        try:
            claims = verify_firebase_token(candidate)
            if is_admin_claims(claims):
                token = candidate
        except HTTPException:
            token = None
    rows = await supabase_request("GET", "/rest/v1/creator_items", token=token, params={"select": "*", "order": "sort_order.asc,created_at.asc"})
    return [map_item(row) for row in rows]


@app.post("/api/items", status_code=201)
async def create_item(item: ItemInput, admin=Depends(current_admin)):
    url = str(item.url)
    if item.type == "Product" and re.search(r"(?:drive|docs)\.google\.com/", url, re.I):
        raise HTTPException(422, "Paid products cannot use Google Drive links.")
    payload = item.model_dump(mode="json")
    payload.update({"id": str(uuid4()), "owner_email": admin["email"]})
    rows = await supabase_request("POST", "/rest/v1/creator_items", token=admin["token"], json=payload, params={"select": "*"}, prefer="return=representation")
    return map_item(rows[0])


@app.patch("/api/items/{item_id}")
async def update_item(item_id: str, item: ItemInput, admin=Depends(current_admin)):
    url = str(item.url)
    if item.type == "Product" and re.search(r"(?:drive|docs)\.google\.com/", url, re.I):
        raise HTTPException(422, "Paid products cannot use Google Drive links.")
    payload = item.model_dump(mode="json")
    payload["url"] = url
    rows = await supabase_request("PATCH", "/rest/v1/creator_items", token=admin["token"], params={"id": f"eq.{item_id}", "owner_email": f"eq.{admin['email']}", "select": "*"}, json=payload, prefer="return=representation")
    if not rows:
        raise HTTPException(404, "Item not found.")
    return map_item(rows[0])


@app.delete("/api/items/{item_id}", status_code=204)
async def delete_item(item_id: str, admin=Depends(current_admin)):
    await supabase_request("DELETE", "/rest/v1/creator_items", token=admin["token"], params={"id": f"eq.{item_id}", "owner_email": f"eq.{admin['email']}"}, prefer="return=minimal")


@app.put("/api/items/order")
async def reorder_items(data: ReorderInput, admin=Depends(current_admin)):
    for position, item_id in enumerate(data.ids):
        await supabase_request("PATCH", "/rest/v1/creator_items", token=admin["token"], params={"id": f"eq.{item_id}", "owner_email": f"eq.{admin['email']}"}, json={"sort_order": position})
    return {"ok": True}


@app.post("/api/items/{item_id}/click", status_code=204)
async def record_click(item_id: str):
    await supabase_request("POST", "/rest/v1/rpc/increment_creator_item_click", json={"item_id": item_id})


@app.post("/api/questions", status_code=201)
async def create_question(question: QuestionInput):
    payload = question.model_dump(mode="json")
    await supabase_request("POST", "/rest/v1/creator_questions", json=payload, prefer="return=minimal")
    return {"ok": True}


@app.post("/api/inquiries", status_code=202)
async def send_inquiry(inquiry: InquiryInput):
    name = inquiry.name.strip()
    message = inquiry.message.strip()
    if not name or not message:
        raise HTTPException(422, "Name and message cannot be blank.")

    subject = " ".join(inquiry.subject.split())
    email_subject = f"Portfolio inquiry: {subject or name}"
    email_text = (
        f"New portfolio inquiry received at {datetime.now(timezone.utc).isoformat()}.\n\n"
        f"Name: {name}\n"
        f"Email: {inquiry.email}\n"
        f"Subject: {subject or '(not provided)'}\n\n"
        f"{message}\n"
    )
    if not await notification_email_sender.send(
        email_subject,
        email_text,
        reply_to=str(inquiry.email),
    ):
        raise HTTPException(503, "Your inquiry could not be delivered. Please try again or email directly.")
    return {"ok": True}


@app.get("/api/questions")
async def list_questions(admin=Depends(current_admin)):
    rows = await supabase_request("GET", "/rest/v1/creator_questions", token=admin["token"], params={"select": "*", "order": "created_at.desc"})
    return rows


@app.delete("/api/questions/{question_id}", status_code=204)
async def delete_question(question_id: str, admin=Depends(current_admin)):
    await supabase_request("DELETE", "/rest/v1/creator_questions", token=admin["token"], params={"id": f"eq.{question_id}"}, prefer="return=minimal")


@app.post("/api/ai/chat")
async def ai_chat(data: AIChatInput):
    if not data.user_input.strip():
        raise HTTPException(422, "Enter a message.")
    try:
        return await ai_gateway.chat(
            agent_name=data.agent,
            history=[message.model_dump(exclude_none=True) for message in data.history],
            user_input=data.user_input.strip(),
        )
    except GatewayUnavailable:
        raise HTTPException(503, ai_gateway_unavailable_message()) from None


@app.post("/api/ai/chat/stream")
async def ai_chat_stream(data: AIChatInput):
    if not data.user_input.strip():
        raise HTTPException(422, "Enter a message.")
    return StreamingResponse(
        ai_gateway.stream(
            agent_name=data.agent,
            history=[message.model_dump(exclude_none=True) for message in data.history],
            user_input=data.user_input.strip(),
        ),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def ai_gateway_unavailable_message() -> str:
    return "Our AI assistant is temporarily unavailable. Please try again shortly."


async def ai_admin_config():
    settings = await ai_gateway.settings()
    agent = await ai_gateway.agent_config("portfolio-assistant")
    keys = await ai_gateway.keys(include_disabled=True)
    return {
        "providers": list(PROVIDERS),
        "primary_provider": settings["primary_provider"],
        "fallback_priority": settings.get("fallback_priority") or list(DEFAULT_FALLBACK_ORDER),
        "model_ids": settings.get("model_ids") or {},
        "agent": {
            "key": agent["agent_key"],
            "preferred_provider": agent.get("preferred_provider"),
            "model_overrides": agent.get("model_overrides") or {},
            "system_prompt": agent["system_prompt"],
            "tools": agent.get("tools") or [],
            "streaming": agent.get("streaming", True),
        },
        "keys": [
            {
                "id": key["id"],
                "provider": key["provider"],
                "label": key["label"],
                "key_hint": key.get("key_hint") or "",
                "enabled": key["enabled"],
                "key_status": key.get("key_status", "active"),
                "last_used_at": key.get("last_used_at"),
                "last_error_code": key.get("last_error_code"),
            }
            for key in keys
        ],
    }


@app.get("/api/ai/admin/config")
async def get_ai_admin_config(admin=Depends(current_admin)):
    try:
        return await ai_admin_config()
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Could not load AI admin configuration.")
        raise HTTPException(503, "AI gateway configuration is unavailable.") from exc


@app.post("/api/ai/admin/test-email")
async def send_ai_admin_test_email(admin=Depends(current_admin)):
    if not await ai_gateway.send_test_email():
        raise HTTPException(503, "The test email could not be delivered. Verify the server SMTP settings.")
    return {"ok": True}


@app.get("/api/ai/admin/models")
async def get_ai_provider_models(provider: Provider = Query(...), admin=Depends(current_admin)):
    for key in await ai_gateway.keys(provider):
        if key.get("key_status") == "invalid":
            continue
        try:
            return await ai_gateway.provider_models(provider, ai_gateway.decrypt_key(key["key_ciphertext"]))
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code == 401:
                await ai_gateway._write_key_health(key, "invalid", 401)
        except (httpx.HTTPError, RuntimeError) as exc:
            logger.warning("Could not list models for %s: %s", provider, type(exc).__name__)
    raise HTTPException(503, "No active provider key could list available models.")


@app.post("/api/ai/admin/keys", status_code=201)
async def add_ai_provider_key(data: AIProviderKeyInput, admin=Depends(current_admin)):
    value = data.api_key.get_secret_value().strip()
    try:
        await ai_gateway.validate_key(data.provider, value)
        ciphertext = ai_gateway.encrypt_key(value)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc
    rows = await ai_gateway._request(
        "POST",
        "/rest/v1/ai_provider_keys",
        body={
            "provider": data.provider,
            "label": data.label.strip(),
            "key_ciphertext": ciphertext,
            "key_hint": value[-4:],
            "enabled": True,
            "key_status": "active",
        },
        prefer="return=representation",
    )
    key = rows[0]
    return {
        "id": key["id"],
        "provider": key["provider"],
        "label": key["label"],
        "key_hint": key["key_hint"],
        "enabled": key["enabled"],
        "key_status": key["key_status"],
    }


@app.put("/api/ai/admin/keys/{key_id}")
async def replace_ai_provider_key(key_id: str, data: AIProviderKeyReplacement, admin=Depends(current_admin)):
    rows = await ai_gateway._request(
        "GET",
        "/rest/v1/ai_provider_keys",
        params={"id": f"eq.{key_id}", "select": "id,provider"},
    )
    if not rows:
        raise HTTPException(404, "Provider key not found.")
    value = data.api_key.get_secret_value().strip()
    try:
        await ai_gateway.validate_key(rows[0]["provider"], value)
        ciphertext = ai_gateway.encrypt_key(value)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc
    fields = {
        "key_ciphertext": ciphertext,
        "key_hint": value[-4:],
        "enabled": True,
        "key_status": "active",
        "cooldown_until": None,
        "last_error_code": None,
    }
    if data.label:
        fields["label"] = data.label.strip()
    await ai_gateway._request(
        "PATCH",
        "/rest/v1/ai_provider_keys",
        params={"id": f"eq.{key_id}"},
        body=fields,
    )
    return await ai_admin_config()


@app.patch("/api/ai/admin/keys/{key_id}")
async def update_ai_provider_key(key_id: str, data: AIProviderKeyUpdate, admin=Depends(current_admin)):
    rows = await ai_gateway._request(
        "GET",
        "/rest/v1/ai_provider_keys",
        params={"id": f"eq.{key_id}", "select": "id,provider,key_ciphertext"},
    )
    if not rows:
        raise HTTPException(404, "Provider key not found.")
    current = rows[0]
    fields: dict[str, Any] = {}
    if data.label:
        fields["label"] = data.label.strip()
    if data.enabled is not None:
        if data.enabled:
            try:
                await ai_gateway.validate_key(
                    current["provider"], ai_gateway.decrypt_key(current["key_ciphertext"])
                )
            except ValueError as exc:
                raise HTTPException(422, str(exc)) from exc
            except RuntimeError as exc:
                raise HTTPException(503, str(exc)) from exc
            fields.update({"key_status": "active", "cooldown_until": None, "last_error_code": None})
        fields["enabled"] = data.enabled
    if fields:
        await ai_gateway._request(
            "PATCH",
            "/rest/v1/ai_provider_keys",
            params={"id": f"eq.{key_id}"},
            body=fields,
        )
    return await ai_admin_config()


@app.put("/api/ai/admin/config")
async def save_ai_admin_config(data: AIGatewayConfigInput, admin=Depends(current_admin)):
    if len(set(data.fallback_priority)) != len(PROVIDERS) or set(data.fallback_priority) != set(PROVIDERS):
        raise HTTPException(422, "Fallback priority must include Groq, Gemini, and OpenRouter exactly once.")
    if data.primary_provider not in data.fallback_priority:
        raise HTTPException(422, "The primary provider must be included in fallback priority.")
    primary_models = (
        data.agent_model_overrides.get(data.primary_provider)
        or data.model_ids.get(data.primary_provider)
        or []
    )
    if not any(model.strip() for model in primary_models):
        raise HTTPException(422, "Load provider models and select at least one model for the primary provider.")
    normalized_models: dict[Provider, list[str]] = {}
    normalized_overrides: dict[Provider, list[str]] = {}
    models_to_validate: dict[Provider, set[str]] = {}
    for model_lists, target in (
        (data.model_ids, normalized_models),
        (data.agent_model_overrides, normalized_overrides),
    ):
        for provider, model_ids in model_lists.items():
            normalized = [model.strip() for model in model_ids if model.strip()]
            if len(normalized) > 10 or len(set(normalized)) != len(normalized):
                raise HTTPException(422, "Each provider can have up to 10 unique model IDs.")
            target[provider] = normalized
            if normalized:
                models_to_validate.setdefault(provider, set()).update(normalized)
    for provider, model_ids in models_to_validate.items():
        try:
            await ai_gateway.validate_models(provider, sorted(model_ids))
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
    tool_names: set[str] = set()
    for tool in data.agent_tools:
        function = tool.get("function")
        name = function.get("name") if isinstance(function, dict) else None
        if (
            tool.get("type") != "function"
            or not isinstance(function, dict)
            or not isinstance(name, str)
            or not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", name)
            or name in tool_names
        ):
            raise HTTPException(422, "Each tool must have a unique named function.")
        tool_names.add(name)
        if not isinstance(function.get("parameters", {}), dict):
            raise HTTPException(422, "Function tool parameters must be a JSON Schema object.")
    try:
        await ai_gateway._request(
            "POST",
            "/rest/v1/rpc/save_ai_gateway_configuration",
            body={
                "p_primary_provider": data.primary_provider,
                "p_fallback_priority": data.fallback_priority,
                "p_model_ids": normalized_models,
                "p_agent_key": "portfolio-assistant",
                "p_agent_config": {
                    "preferred_provider": data.agent_preferred_provider,
                    "model_overrides": {
                        provider: models for provider, models in normalized_overrides.items() if models
                    },
                    "system_prompt": data.agent_system_prompt,
                    "tools": data.agent_tools,
                    "streaming": data.agent_streaming,
                },
            },
        )
    except Exception as exc:
        logger.exception("Could not save AI gateway configuration.")
        raise HTTPException(503, "AI gateway configuration could not be saved.") from exc
    return await ai_admin_config()
