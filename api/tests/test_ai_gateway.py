import json
import sys
import unittest
from pathlib import Path
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import httpx
from cryptography.fernet import Fernet

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ai_gateway import AIGateway, GatewayUnavailable, UNAVAILABLE_MESSAGE
from email_alerts import SMTPEmailSender


class FakeDatabase:
    def __init__(self, keys):
        self.settings = {
            "id": "global",
            "primary_provider": "groq",
            "fallback_priority": ["groq", "gemini", "openrouter"],
            "model_ids": {
                "groq": ["groq-test-model"],
                "gemini": ["gemini-test-model"],
                "openrouter": ["openrouter/test-model"],
            },
        }
        self.agent = {
            "agent_key": "portfolio-assistant",
            "enabled": True,
            "preferred_provider": None,
            "model_overrides": {},
            "system_prompt": "Test system prompt",
            "tools": [],
            "streaming": False,
        }
        self.keys = keys
        self.usage = []
        self.fallbacks = []
        self.alert_active = False
        self.alert_claims = 0
        self.alert_cooldowns = []

    async def request(self, method, path, *, params=None, json=None, prefer=None):
        params = params or {}
        if path == "/rest/v1/ai_gateway_settings":
            return [self.settings]
        if path == "/rest/v1/ai_agent_configs":
            return [self.agent]
        if path == "/rest/v1/ai_provider_keys":
            rows = self.keys
            provider = params.get("provider")
            if provider:
                rows = [row for row in rows if row["provider"] == provider.removeprefix("eq.")]
            key_id = params.get("id")
            if key_id:
                rows = [row for row in rows if row["id"] == key_id.removeprefix("eq.")]
            if params.get("enabled") == "eq.true":
                rows = [row for row in rows if row["enabled"]]
            if method == "PATCH":
                for row in rows:
                    row.update(json or {})
                return rows
            if method == "POST":
                self.keys.append({"id": "new", **(json or {})})
                return [self.keys[-1]]
            return rows
        if path == "/rest/v1/ai_gateway_usage":
            self.usage.append(json)
            return None
        if path == "/rest/v1/ai_gateway_fallback_history":
            self.fallbacks.append(json)
            return None
        if path == "/rest/v1/rpc/claim_ai_gateway_outage_alert":
            self.alert_claims += 1
            self.alert_cooldowns.append(json.get("p_cooldown_seconds"))
            if self.alert_active:
                return False
            self.alert_active = True
            return True
        if path == "/rest/v1/rpc/resolve_ai_gateway_outage":
            was_active = self.alert_active
            self.alert_active = False
            return was_active
        raise AssertionError(f"Unexpected database request: {method} {path}")


def make_key(fernet, provider, key_id, value):
    return {
        "id": key_id,
        "provider": provider,
        "label": key_id,
        "key_ciphertext": fernet.encrypt(value.encode()).decode(),
        "key_hint": value[-4:],
        "enabled": True,
        "key_status": "active",
        "cooldown_until": None,
    }


class RecordingEmailSender:
    def __init__(self):
        self.messages = []

    async def send(self, subject, text):
        self.messages.append((subject, text))
        return True


class BrokenEmailSender:
    async def send(self, subject, text):
        raise RuntimeError("private email delivery detail")


class FailingEventStream(httpx.AsyncByteStream):
    async def __aiter__(self):
        yield b'data: {"choices":[{"delta":{"content":"partial answer"}}]}\n\n'
        raise httpx.ReadTimeout("provider stream timed out")

    async def aclose(self):
        return None


class AIGatewayFailureTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.encryption_key = Fernet.generate_key()
        self.fernet = Fernet(self.encryption_key)

    async def test_http_provider_failures_rotate_to_gemini(self):
        cases = {
            401: "invalid",
            402: "active",
            403: "active",
            429: "active",
            500: "active",
            502: "active",
            503: "active",
            504: "active",
        }
        for status, expected_status in cases.items():
            with self.subTest(status=status):
                requests = []

                def handler(request):
                    requests.append(request)
                    if "api.groq.com" in str(request.url):
                        return httpx.Response(status, json={"error": "must not reach visitor"})
                    return httpx.Response(
                        200,
                        json={"candidates": [{"content": {"parts": [{"text": "Gemini fallback"}]}}]},
                    )

                database = FakeDatabase([
                    make_key(self.fernet, "groq", "groq-key", "gsk-test-key"),
                    make_key(self.fernet, "gemini", "gemini-key", "gemini-test-key"),
                ])
                gateway = AIGateway(
                    database.request,
                    encryption_key=self.encryption_key.decode(),
                    retry_limit=0,
                    retry_base_seconds=0,
                    transport=httpx.MockTransport(handler),
                )
                result = await gateway.chat(
                    agent_name="portfolio-assistant", history=[], user_input="Hello"
                )

                self.assertEqual(result["provider"], "gemini")
                self.assertEqual(result["text"], "Gemini fallback")
                self.assertEqual(database.keys[0]["key_status"], expected_status)
                self.assertTrue(database.keys[0]["enabled"])
                if status in {402, 403, 429}:
                    self.assertIsNotNone(database.keys[0]["cooldown_until"])
                self.assertEqual(database.usage[0]["failure_reason"], gateway._failure_reason(status))
                self.assertEqual(len(database.fallbacks), 1)

    async def test_network_failure_falls_back_without_exposing_provider_detail(self):
        def handler(request):
            if "api.groq.com" in str(request.url):
                raise httpx.ConnectTimeout("private connection detail", request=request)
            return httpx.Response(
                200,
                json={"candidates": [{"content": {"parts": [{"text": "Recovered"}]}}]},
            )

        database = FakeDatabase([
            make_key(self.fernet, "groq", "groq-key", "gsk-test-key"),
            make_key(self.fernet, "gemini", "gemini-key", "gemini-test-key"),
        ])
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
        )
        result = await gateway.chat(
            agent_name="portfolio-assistant", history=[], user_input="Hello"
        )
        self.assertEqual(result["provider"], "gemini")
        self.assertEqual(database.usage[0]["failure_reason"], "network_timeout")

    async def test_all_provider_failures_return_generic_error_and_dedupe_alerts(self):
        def handler(request):
            return httpx.Response(503, json={"error": "private provider response"})

        email_sender = RecordingEmailSender()
        database = FakeDatabase([
            make_key(self.fernet, "groq", "groq-key", "gsk-test-key"),
            make_key(self.fernet, "gemini", "gemini-key", "gemini-test-key"),
            make_key(self.fernet, "openrouter", "openrouter-key", "or-test-key"),
        ])
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
            email_sender=email_sender,
            dashboard_url="https://portfolio.example/creator/admin",
            alert_cooldown_seconds=120,
        )
        for _ in range(2):
            with self.assertRaises(GatewayUnavailable) as failure:
                await gateway.chat(agent_name="portfolio-assistant", history=[], user_input="Hi")
            self.assertEqual(str(failure.exception), UNAVAILABLE_MESSAGE)

        self.assertEqual(len(email_sender.messages), 1)
        subject, email_body = email_sender.messages[0]
        self.assertEqual(subject, "AI gateway outage")
        self.assertIn("Groq", email_body)
        self.assertIn("Google Gemini", email_body)
        self.assertIn("OpenRouter", email_body)
        self.assertIn("provider_unavailable", email_body)
        self.assertIn(" at 20", email_body)
        self.assertIn("https://portfolio.example/creator/admin", email_body)
        self.assertNotIn("private provider response", email_body)
        self.assertEqual(database.alert_claims, 2)
        self.assertEqual(database.alert_cooldowns, [120, 120])

    async def test_retry_after_zero_retries_rate_limited_key_with_a_bound(self):
        groq_attempts = 0

        def handler(request):
            nonlocal groq_attempts
            if "api.groq.com" in str(request.url):
                groq_attempts += 1
                if groq_attempts == 1:
                    return httpx.Response(429, headers={"Retry-After": "0"})
                return httpx.Response(
                    200,
                    json={"choices": [{"message": {"content": "Recovered"}}]},
                )
            raise AssertionError("Unexpected fallback provider request")

        database = FakeDatabase([make_key(self.fernet, "groq", "groq-key", "gsk-test-key")])
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=1,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
        )
        result = await gateway.chat(agent_name="portfolio-assistant", history=[], user_input="Hi")
        self.assertEqual(groq_attempts, 2)
        self.assertEqual(result["text"], "Recovered")
        self.assertEqual(result["provider"], "groq")

    async def test_configured_models_are_tried_in_order_before_provider_fallback(self):
        requests = []

        def handler(request):
            requests.append(request)
            if request.url.host == "api.groq.com" and len(requests) == 1:
                return httpx.Response(404, json={"error": "model is no longer available"})
            return httpx.Response(200, json={"choices": [{"message": {"content": "Second model worked"}}]})

        database = FakeDatabase([make_key(self.fernet, "groq", "groq-key", "gsk-test-key")])
        database.settings["model_ids"]["groq"] = ["retired-model", "available-model"]
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
        )
        result = await gateway.chat(agent_name="portfolio-assistant", history=[], user_input="Hello")
        self.assertEqual(result["model"], "available-model")
        self.assertEqual(result["text"], "Second model worked")
        self.assertEqual([entry["model_id"] for entry in database.fallbacks], ["retired-model"])

    async def test_invalid_key_rotates_to_another_key_for_the_same_provider(self):
        requests = []

        def handler(request):
            requests.append(request)
            if request.headers.get("Authorization") == "Bearer gsk-first-key":
                return httpx.Response(401)
            return httpx.Response(200, json={"choices": [{"message": {"content": "Second key"}}]})

        database = FakeDatabase([
            make_key(self.fernet, "groq", "first", "gsk-first-key"),
            make_key(self.fernet, "groq", "second", "gsk-second-key"),
        ])
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
        )
        result = await gateway.chat(agent_name="portfolio-assistant", history=[], user_input="Hello")
        self.assertEqual(result["provider"], "groq")
        self.assertEqual(result["text"], "Second key")
        self.assertEqual(database.keys[0]["key_status"], "invalid")
        self.assertEqual(database.keys[1]["key_status"], "active")
        self.assertEqual(len(requests), 2)

    async def test_recovery_email_is_sent_after_service_resumes(self):
        outage = True

        def handler(request):
            nonlocal outage
            if outage:
                return httpx.Response(503)
            return httpx.Response(200, json={"choices": [{"message": {"content": "Service restored"}}]})

        email_sender = RecordingEmailSender()
        database = FakeDatabase([make_key(self.fernet, "groq", "groq-key", "gsk-test-key")])
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
            email_sender=email_sender,
            dashboard_url="https://portfolio.example/creator/admin",
        )
        with self.assertRaises(GatewayUnavailable):
            await gateway.chat(agent_name="portfolio-assistant", history=[], user_input="Hello")
        outage = False
        result = await gateway.chat(agent_name="portfolio-assistant", history=[], user_input="Hello")
        self.assertEqual(result["text"], "Service restored")
        self.assertEqual(len(email_sender.messages), 2)
        self.assertEqual(email_sender.messages[1][0], "AI gateway service recovered")
        self.assertIn("https://portfolio.example/creator/admin", email_sender.messages[1][1])

    async def test_smtp_sender_uses_starttls_on_configured_port(self):
        sender = SMTPEmailSender(
            host="smtp.gmail.com",
            port="587",
            username="sender@example.com",
            password="app-password",
            admin_email="admin@example.com",
            from_email="sender@example.com",
        )
        with patch("email_alerts.smtplib.SMTP") as smtp_factory:
            smtp = smtp_factory.return_value.__enter__.return_value
            self.assertTrue(await sender.send(
                "Test subject",
                "Test message",
                reply_to="visitor@example.com",
            ))
        smtp_factory.assert_called_once_with("smtp.gmail.com", 587, timeout=10)
        smtp.starttls.assert_called_once()
        smtp.login.assert_called_once_with("sender@example.com", "app-password")
        message = smtp.send_message.call_args.args[0]
        self.assertEqual(message["To"], "admin@example.com")
        self.assertEqual(message["Subject"], "Test subject")
        self.assertEqual(message["Reply-To"], "visitor@example.com")
        self.assertEqual(message.get_content().strip(), "Test message")

    async def test_smtp_delivery_failure_is_reported_without_raising(self):
        sender = SMTPEmailSender(
            host="smtp.gmail.com",
            port="587",
            username="sender@example.com",
            password="app-password",
            admin_email="admin@example.com",
            from_email="sender@example.com",
        )
        with patch("email_alerts.smtplib.SMTP", side_effect=OSError("private SMTP detail")):
            self.assertFalse(await sender.send("Test subject", "Test message"))

    async def test_smtp_sender_rejects_non_starttls_port(self):
        sender = SMTPEmailSender(
            host="smtp.gmail.com",
            port="465",
            username="sender@example.com",
            password="app-password",
            admin_email="admin@example.com",
            from_email="sender@example.com",
        )
        with patch("email_alerts.smtplib.SMTP") as smtp_factory:
            self.assertFalse(await sender.send("Test subject", "Test message"))
        smtp_factory.assert_not_called()

    async def test_email_sender_failure_does_not_change_gateway_failure_response(self):
        database = FakeDatabase([make_key(self.fernet, "groq", "groq-key", "gsk-test-key")])
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            email_sender=BrokenEmailSender(),
            transport=httpx.MockTransport(lambda request: httpx.Response(503)),
        )
        with self.assertRaises(GatewayUnavailable) as failure:
            await gateway.chat(agent_name="portfolio-assistant", history=[], user_input="Hello")
        self.assertEqual(str(failure.exception), UNAVAILABLE_MESSAGE)

    async def test_circuit_breaker_recovers_after_its_cooldown(self):
        gateway = AIGateway(FakeDatabase([]).request, encryption_key=self.encryption_key.decode())
        gateway._record_provider_failure("groq")
        gateway._record_provider_failure("groq")
        gateway._record_provider_failure("groq")
        self.assertTrue(gateway._is_circuit_open("groq"))
        failures, _ = gateway.circuits["groq"]
        gateway.circuits["groq"] = (failures, datetime.now(timezone.utc) - timedelta(seconds=1))
        self.assertFalse(gateway._is_circuit_open("groq"))

    async def test_streaming_failure_falls_back_to_gemini(self):
        def handler(request):
            if "api.groq.com" in str(request.url):
                return httpx.Response(401, json={"error": "private key detail"})
            return httpx.Response(
                200,
                headers={"Content-Type": "text/event-stream"},
                text='data: {"candidates":[{"content":{"parts":[{"text":"Streamed answer"}]}}]}\n\n',
            )

        database = FakeDatabase([
            make_key(self.fernet, "groq", "groq-key", "gsk-test-key"),
            make_key(self.fernet, "gemini", "gemini-key", "gemini-test-key"),
        ])
        database.agent["streaming"] = True
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
        )
        response = "".join([
            frame async for frame in gateway.stream(
                agent_name="portfolio-assistant", history=[], user_input="Hello"
            )
        ])
        self.assertIn('event: delta\ndata: {"text": "Streamed answer"}', response)
        self.assertIn('"provider": "gemini"', response)
        self.assertNotIn("private key detail", response)

    async def test_streaming_mid_response_failure_resets_and_falls_back(self):
        def handler(request):
            if "api.groq.com" in str(request.url):
                return httpx.Response(200, stream=FailingEventStream())
            return httpx.Response(
                200,
                headers={"Content-Type": "text/event-stream"},
                text='data: {"candidates":[{"content":{"parts":[{"text":"Gemini recovery"}]}}]}\n\n',
            )

        database = FakeDatabase([
            make_key(self.fernet, "groq", "groq-key", "gsk-test-key"),
            make_key(self.fernet, "gemini", "gemini-key", "gemini-test-key"),
        ])
        database.agent["streaming"] = True
        gateway = AIGateway(
            database.request,
            encryption_key=self.encryption_key.decode(),
            retry_limit=0,
            retry_base_seconds=0,
            transport=httpx.MockTransport(handler),
        )
        response = "".join([
            frame async for frame in gateway.stream(
                agent_name="portfolio-assistant", history=[], user_input="Hello"
            )
        ])
        self.assertIn('event: delta\ndata: {"text": "partial answer"}', response)
        self.assertIn("event: reset", response)
        self.assertIn('event: delta\ndata: {"text": "Gemini recovery"}', response)
        self.assertIn('"provider": "gemini"', response)

    async def test_model_catalog_only_returns_available_open_weight_models(self):
        def handler(request):
            if "api.groq.com" in str(request.url):
                return httpx.Response(200, json={"data": [
                    {"id": "llama-3.3-70b", "owned_by": "Meta"},
                    {"id": "closed-model", "owned_by": "provider"},
                ]})
            if "openrouter.ai" in str(request.url):
                return httpx.Response(200, json={"data": [
                    {"id": "open/verified", "hugging_face_id": "org/model"},
                    {"id": "closed/unknown"},
                ]})
            return httpx.Response(200, json={"models": [
                {"name": "models/gemini-live", "supportedGenerationMethods": ["generateContent"]},
                {"name": "models/embedding-only", "supportedGenerationMethods": ["embedContent"]},
            ]})

        gateway = AIGateway(
            FakeDatabase([]).request,
            encryption_key=self.encryption_key.decode(),
            transport=httpx.MockTransport(handler),
        )
        groq_models = await gateway.provider_models("groq", "test-key")
        router_models = await gateway.provider_models("openrouter", "test-key")
        gemini_models = await gateway.provider_models("gemini", "test-key")
        self.assertEqual([model["id"] for model in groq_models], ["llama-3.3-70b"])
        self.assertEqual([model["id"] for model in router_models], ["open/verified"])
        self.assertEqual([model["id"] for model in gemini_models], ["gemini-live"])


if __name__ == "__main__":
    unittest.main()
