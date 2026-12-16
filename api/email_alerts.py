import asyncio
import logging
import os
import smtplib
import ssl
from email.message import EmailMessage
from typing import Protocol

logger = logging.getLogger("ai_gateway.email")


class EmailSender(Protocol):
    async def send(self, subject: str, text: str, *, reply_to: str | None = None) -> bool: ...


class SMTPEmailSender:
    def __init__(
        self,
        *,
        host: str | None = None,
        port: str | int | None = None,
        username: str | None = None,
        password: str | None = None,
        admin_email: str | None = None,
        from_email: str | None = None,
    ) -> None:
        self.host = host if host is not None else os.getenv("SMTP_HOST", "")
        self.port = port if port is not None else os.getenv("SMTP_PORT", "587")
        self.username = username if username is not None else os.getenv("SMTP_USERNAME", "")
        self.password = password if password is not None else os.getenv("SMTP_PASSWORD", "")
        self.admin_email = admin_email if admin_email is not None else os.getenv("ADMIN_ALERT_EMAIL", "")
        self.from_email = from_email if from_email is not None else os.getenv("ALERT_FROM_EMAIL", "")

    async def send(self, subject: str, text: str, *, reply_to: str | None = None) -> bool:
        if not all((self.host, self.username, self.password, self.admin_email, self.from_email)):
            logger.warning("SMTP alerting is not configured; email was not sent.")
            return False
        try:
            await asyncio.to_thread(self._send_sync, subject, text, reply_to)
            return True
        except Exception as exc:
            logger.warning("SMTP email delivery failed (%s).", type(exc).__name__)
            return False

    def _send_sync(self, subject: str, text: str, reply_to: str | None) -> None:
        port = int(self.port)
        if port != 587:
            raise ValueError("SMTP STARTTLS requires port 587.")

        message = EmailMessage()
        message["From"] = self.from_email
        message["To"] = self.admin_email
        message["Subject"] = subject
        if reply_to:
            message["Reply-To"] = reply_to
        message.set_content(text)

        with smtplib.SMTP(self.host, port, timeout=10) as smtp:
            smtp.ehlo()
            smtp.starttls(context=ssl.create_default_context())
            smtp.ehlo()
            smtp.login(self.username, self.password)
            smtp.send_message(message)
