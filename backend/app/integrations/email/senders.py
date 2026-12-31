import logging
import smtplib
import ssl
from dataclasses import dataclass
from email.headerregistry import Address
from email.message import EmailMessage
from typing import Protocol

from app.core.config import Settings
from app.core.enums import EmailDelivery
from app.core.errors import ExternalServiceError

SMTP_TIMEOUT_SECONDS = 10
EMAIL_UNAVAILABLE_MESSAGE = "Por ahora no podemos enviar correos. Inténtalo más tarde."

logger = logging.getLogger("uvicorn.error")


@dataclass(frozen=True)
class OutgoingEmail:
    recipient: str
    subject: str
    body: str


class EmailDeliveryError(Exception):
    """The email service did not accept the message."""


class EmailSender(Protocol):
    def send(self, email: OutgoingEmail) -> None: ...


class ConsoleEmailSender:
    """Shows emails in the terminal. Only for local use, because the links in them are private."""

    def send(self, email: OutgoingEmail) -> None:
        logger.info("Email to %s: %s\n%s", email.recipient, email.subject, email.body)


@dataclass(frozen=True)
class SmtpEmailSender:
    host: str
    port: int
    user: str
    app_password: str
    sender_name: str

    def send(self, email: OutgoingEmail) -> None:
        message = EmailMessage()
        message["From"] = Address(self.sender_name, addr_spec=self.user)
        message["To"] = Address(addr_spec=email.recipient)
        message["Subject"] = email.subject
        message.set_content(email.body)
        try:
            with smtplib.SMTP_SSL(
                self.host,
                self.port,
                timeout=SMTP_TIMEOUT_SECONDS,
                context=ssl.create_default_context(),
            ) as connection:
                connection.login(self.user, self.app_password)
                connection.send_message(message)
        except (smtplib.SMTPException, OSError) as error:
            raise EmailDeliveryError(type(error).__name__) from error


def build_email_sender(settings: Settings) -> EmailSender:
    if settings.email_delivery is EmailDelivery.CONSOLE:
        return ConsoleEmailSender()
    if settings.email_delivery is EmailDelivery.SMTP:
        assert settings.smtp_user and settings.smtp_app_password
        return SmtpEmailSender(
            host=settings.smtp_host,
            port=settings.smtp_port,
            user=settings.smtp_user,
            app_password=settings.smtp_app_password.get_secret_value(),
            sender_name=settings.email_sender_name,
        )
    raise ExternalServiceError(EMAIL_UNAVAILABLE_MESSAGE)
