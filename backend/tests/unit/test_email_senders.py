import smtplib
from email.message import EmailMessage
from types import TracebackType
from typing import Any, Self

import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.enums import EmailDelivery
from app.core.errors import ExternalServiceError
from app.integrations.email.senders import (
    ConsoleEmailSender,
    EmailDeliveryError,
    OutgoingEmail,
    SmtpEmailSender,
    build_email_sender,
)

EMAIL = OutgoingEmail("ana@example.com", "Elige una contraseña", "Hola, Ana ñ")


def build_settings(**values: Any) -> Settings:
    return Settings(
        _env_file=None,
        **{"database_url": "postgresql://localhost/app", "smtp_app_password": None, **values},
    )


class FakeSmtpConnection:
    sent_messages: list[EmailMessage]
    login_error: Exception | None = None

    def __init__(self, *_arguments: object, **_options: object) -> None:
        type(self).sent_messages = []

    def __enter__(self) -> Self:
        return self

    def __exit__(
        self,
        _type: type[BaseException] | None,
        _error: BaseException | None,
        _traceback: TracebackType | None,
    ) -> None:
        return None

    def login(self, _user: str, _password: str) -> None:
        if self.login_error:
            raise self.login_error

    def send_message(self, message: EmailMessage) -> None:
        self.sent_messages.append(message)


@pytest.fixture
def smtp_sender() -> SmtpEmailSender:
    return SmtpEmailSender("smtp.example.com", 465, "app@example.com", "password", "Meeplario")


def test_smtp_sends_the_message_with_accents(
    monkeypatch: pytest.MonkeyPatch, smtp_sender: SmtpEmailSender
) -> None:
    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSmtpConnection)

    smtp_sender.send(EMAIL)

    message = FakeSmtpConnection.sent_messages[0]
    assert message["To"] == "ana@example.com"
    assert message["From"] == "Meeplario <app@example.com>"
    assert message["Subject"] == "Elige una contraseña"
    assert message.get_content() == "Hola, Ana ñ\n"


@pytest.mark.parametrize(
    "service_error",
    [smtplib.SMTPAuthenticationError(535, b"rejected"), TimeoutError(), ConnectionRefusedError()],
)
def test_smtp_failures_become_one_known_error(
    monkeypatch: pytest.MonkeyPatch, smtp_sender: SmtpEmailSender, service_error: Exception
) -> None:
    monkeypatch.setattr(FakeSmtpConnection, "login_error", service_error)
    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSmtpConnection)

    with pytest.raises(EmailDeliveryError):
        smtp_sender.send(EMAIL)


def test_emails_are_disabled_unless_configured() -> None:
    with pytest.raises(ExternalServiceError):
        build_email_sender(build_settings())


def test_console_delivery_never_uses_the_network() -> None:
    settings = build_settings(email_delivery=EmailDelivery.CONSOLE)

    assert isinstance(build_email_sender(settings), ConsoleEmailSender)


def test_smtp_password_works_with_the_spaces_gmail_shows() -> None:
    settings = build_settings(
        email_delivery=EmailDelivery.SMTP,
        smtp_user="app@example.com",
        smtp_app_password=" abcd efgh ijkl mnop ",
    )
    sender = build_email_sender(settings)

    assert isinstance(sender, SmtpEmailSender)
    assert sender.app_password == "abcdefghijklmnop"


@pytest.mark.parametrize(
    "account",
    [{"smtp_user": None, "smtp_app_password": "x"}, {"smtp_user": "a@example.com"}],
)
def test_smtp_needs_a_complete_account(account: dict[str, str | None]) -> None:
    with pytest.raises(ValidationError):
        build_settings(email_delivery=EmailDelivery.SMTP, **account)


def test_settings_never_show_the_smtp_password() -> None:
    assert "very-secret" not in repr(build_settings(smtp_app_password="very-secret"))


def test_app_address_has_no_final_slash() -> None:
    assert (
        build_settings(app_base_url="https://example.com/ ").app_base_url == "https://example.com"
    )
