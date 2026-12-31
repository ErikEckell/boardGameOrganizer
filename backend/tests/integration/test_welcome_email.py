from fastapi import status
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.enums import EmailDelivery
from app.routers.dependencies import get_optional_email_sender
from tests.conftest import RecordingEmailSender
from tests.integration.helpers import VALID_PASSWORD, log_in, register


def test_new_account_gets_one_welcome_email(
    api_client: TestClient, automatic_email_sender: RecordingEmailSender
) -> None:
    register(api_client, "Erik")
    log_in(api_client, "erik@example.com")

    assert [email.recipient for email in automatic_email_sender.emails] == ["erik@example.com"]
    assert "Hola, Erik" in automatic_email_sender.emails[0].body
    assert VALID_PASSWORD not in automatic_email_sender.emails[0].body


def test_rejected_registration_sends_nothing(
    api_client: TestClient, automatic_email_sender: RecordingEmailSender
) -> None:
    register(api_client, "erik")
    register(api_client, "erik", email="other@example.com")

    assert len(automatic_email_sender.emails) == 1


def test_account_is_created_even_if_the_email_fails(
    api_client: TestClient, automatic_email_sender: RecordingEmailSender
) -> None:
    automatic_email_sender.is_failing = True

    assert register(api_client).status_code == status.HTTP_201_CREATED
    assert api_client.get("/api/auth/me").status_code == status.HTTP_200_OK


def test_welcome_email_is_skipped_when_emails_are_disabled() -> None:
    settings = Settings(
        _env_file=None,
        database_url="postgresql://localhost/app",
        email_delivery=EmailDelivery.DISABLED,
    )

    assert get_optional_email_sender(settings) is None
