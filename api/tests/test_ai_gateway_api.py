import os
import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx
from cryptography.fernet import Fernet

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.update({
    "SUPABASE_URL": "https://example.supabase.co",
    "SUPABASE_PUBLISHABLE_KEY": "test-publishable-key",
    "SUPABASE_SERVICE_ROLE_KEY": "test-service-role-key",
    "FIREBASE_PROJECT_ID": "test-firebase-project",
    "CORS_ORIGINS": "https://bsa-porfolio.vercel.app,http://localhost:5173",
    "AI_CONFIG_ENCRYPTION_KEY": Fernet.generate_key().decode(),
})

from ai_gateway import GatewayUnavailable, UNAVAILABLE_MESSAGE
from main import ai_gateway, app, current_admin, notification_email_sender, notification_email_sender


class AIGatewayRouteTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://test",
        )

    async def asyncTearDown(self):
        await self.client.aclose()
        app.dependency_overrides.pop(current_admin, None)

    async def test_all_provider_failures_are_sanitized_for_visitors(self):
        with patch.object(ai_gateway, "chat", new=AsyncMock(side_effect=GatewayUnavailable)):
            response = await self.client.post(
                "/api/ai/chat",
                json={"agent": "portfolio-assistant", "history": [], "user_input": "Hello"},
            )
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {"detail": UNAVAILABLE_MESSAGE})
        self.assertNotIn("provider", response.text.lower())

    async def test_stream_route_returns_server_generated_safe_error_event(self):
        async def fake_stream(**kwargs):
            yield 'event: error\ndata: {"message": "Our AI assistant is temporarily unavailable. Please try again shortly."}\n\n'

        with patch.object(ai_gateway, "stream", new=fake_stream):
            response = await self.client.post(
                "/api/ai/chat/stream",
                json={"agent": "portfolio-assistant", "history": [], "user_input": "Hello"},
            )
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/event-stream", response.headers["content-type"])
        self.assertIn(UNAVAILABLE_MESSAGE, response.text)

    async def test_test_email_endpoint_requires_admin_authentication(self):
        response = await self.client.post("/api/ai/admin/test-email")
        self.assertEqual(response.status_code, 401)

        async def authenticated_admin():
            return {"token": "test-token", "email": "admin@example.com"}

        app.dependency_overrides[current_admin] = authenticated_admin
        with patch.object(ai_gateway, "send_test_email", new=AsyncMock(return_value=True)):
            response = await self.client.post("/api/ai/admin/test-email")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"ok": True})

    async def test_cors_preflight_allows_production_vercel_origin(self):
        response = await self.client.options(
            "/api/items",
            headers={
                "Origin": "https://bsa-porfolio.vercel.app",
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization,content-type",
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "https://bsa-porfolio.vercel.app",
        )

    async def test_test_email_endpoint_does_not_expose_delivery_errors(self):
        async def authenticated_admin():
            return {"token": "test-token", "email": "admin@example.com"}

        app.dependency_overrides[current_admin] = authenticated_admin
        with patch.object(ai_gateway, "send_test_email", new=AsyncMock(return_value=False)):
            response = await self.client.post("/api/ai/admin/test-email")
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("password", response.text.lower())
        self.assertNotIn("private smtp detail", response.text.lower())

    async def test_public_inquiry_sends_email_with_reply_to(self):
        with patch.object(
            notification_email_sender,
            "send",
            new=AsyncMock(return_value=True),
        ) as send:
            response = await self.client.post(
                "/api/inquiries",
                json={
                    "name": "Alex",
                    "email": "alex@example.com",
                    "subject": "Project inquiry\r\nBcc: attacker@example.com",
                    "message": "I would like to discuss an automation project.",
                },
            )

        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"ok": True})
        args, kwargs = send.await_args
        self.assertEqual(args[0], "Portfolio inquiry: Project inquiry Bcc: attacker@example.com")
        self.assertIn("I would like to discuss an automation project.", args[1])
        self.assertEqual(kwargs["reply_to"], "alex@example.com")

    async def test_inquiry_reports_delivery_failure_without_exposing_smtp_details(self):
        with patch.object(
            notification_email_sender,
            "send",
            new=AsyncMock(return_value=False),
        ):
            response = await self.client.post(
                "/api/inquiries",
                json={
                    "name": "Alex",
                    "email": "alex@example.com",
                    "subject": "",
                    "message": "Please contact me.",
                },
            )

        self.assertEqual(response.status_code, 503)
        self.assertNotIn("smtp", response.text.lower())
        self.assertNotIn("password", response.text.lower())

    async def test_public_inquiry_sends_email_with_reply_to(self):
        with patch.object(
            notification_email_sender,
            "send",
            new=AsyncMock(return_value=True),
        ) as send:
            response = await self.client.post(
                "/api/inquiries",
                json={
                    "name": "Alex",
                    "email": "alex@example.com",
                    "subject": "Project inquiry\r\nBcc: attacker@example.com",
                    "message": "I would like to discuss an automation project.",
                },
            )

        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"ok": True})
        args, kwargs = send.await_args
        self.assertEqual(args[0], "Portfolio inquiry: Project inquiry Bcc: attacker@example.com")
        self.assertIn("I would like to discuss an automation project.", args[1])
        self.assertEqual(kwargs["reply_to"], "alex@example.com")

    async def test_inquiry_reports_delivery_failure_without_exposing_smtp_details(self):
        with patch.object(
            notification_email_sender,
            "send",
            new=AsyncMock(return_value=False),
        ):
            response = await self.client.post(
                "/api/inquiries",
                json={
                    "name": "Alex",
                    "email": "alex@example.com",
                    "subject": "",
                    "message": "Please contact me.",
                },
            )

        self.assertEqual(response.status_code, 503)
        self.assertNotIn("smtp", response.text.lower())
        self.assertNotIn("password", response.text.lower())

    async def test_gateway_config_requires_a_primary_provider_model(self):
        async def authenticated_admin():
            return {"token": "test-token", "email": "admin@example.com"}

        app.dependency_overrides[current_admin] = authenticated_admin
        response = await self.client.put(
            "/api/ai/admin/config",
            json={
                "primary_provider": "groq",
                "fallback_priority": ["groq", "gemini", "openrouter"],
                "model_ids": {},
                "agent_preferred_provider": None,
                "agent_model_overrides": {},
                "agent_system_prompt": "Test system prompt",
                "agent_tools": [],
                "agent_streaming": True,
            },
        )
        self.assertEqual(response.status_code, 422)
        self.assertIn("select at least one model", response.json()["detail"].lower())


if __name__ == "__main__":
    unittest.main()
