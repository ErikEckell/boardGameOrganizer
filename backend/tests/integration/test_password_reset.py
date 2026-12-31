import re
from datetime import timedelta

import pytest
from fastapi import FastAPI, status
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.config import Settings, get_settings
from app.core.enums import EmailDelivery, RateLimitedAction
from app.integrations.email.senders import EmailDeliveryError, OutgoingEmail
from app.models.authentication import EmailActionToken
from app.routers.dependencies import get_email_sender
from app.services.rate_limits import RATE_LIMITS
from tests.conftest import ClientFactory
from tests.integration.helpers import VALID_PASSWORD, log_in, register

NEW_PASSWORD = "a-new-password"
ERIK_EMAIL = "erik@example.com"
MAXIMUM_REQUESTS = RATE_LIMITS[RateLimitedAction.PASSWORD_RESET_REQUEST].maximum_attempts


class RecordingEmailSender:
    def __init__(self) -> None:
        self.emails: list[OutgoingEmail] = []
        self.is_failing = False

    def send(self, email: OutgoingEmail) -> None:
        if self.is_failing:
            raise EmailDeliveryError
        self.emails.append(email)

    def read_last_token(self) -> str:
        link = re.search(r"/reset-password#(\S+)", self.emails[-1].body)
        assert link is not None
        return link.group(1)


@pytest.fixture
def email_sender(application: FastAPI) -> RecordingEmailSender:
    sender = RecordingEmailSender()
    application.dependency_overrides[get_email_sender] = lambda: sender
    return sender


def ask_for_reset(client: TestClient, email: str = ERIK_EMAIL) -> Response:
    return client.post("/api/auth/password-reset-requests", json={"email": email})


def choose_password(client: TestClient, token: str, password: str = NEW_PASSWORD) -> Response:
    return client.post("/api/auth/password-resets", json={"token": token, "password": password})


def test_reset_changes_the_password_and_closes_other_sessions(
    create_client: ClientFactory, email_sender: RecordingEmailSender
) -> None:
    computer, phone = create_client(), create_client()
    register(computer)
    assert ask_for_reset(phone, " ERIK@example.com ").status_code == status.HTTP_202_ACCEPTED

    response = choose_password(phone, email_sender.read_last_token())

    assert response.json()["username"] == "erik"
    assert email_sender.emails[0].recipient == ERIK_EMAIL
    assert phone.get("/api/auth/me").status_code == status.HTTP_200_OK
    assert computer.get("/api/auth/me").status_code == status.HTTP_401_UNAUTHORIZED
    old_login = log_in(computer, ERIK_EMAIL, VALID_PASSWORD)
    assert old_login.status_code == status.HTTP_401_UNAUTHORIZED
    assert log_in(computer, ERIK_EMAIL, NEW_PASSWORD).status_code == status.HTTP_200_OK


def test_unknown_email_gets_the_same_answer_and_no_email(
    api_client: TestClient, email_sender: RecordingEmailSender
) -> None:
    register(api_client)
    known = ask_for_reset(api_client)
    unknown = ask_for_reset(api_client, "nobody@example.com")

    assert (known.status_code, known.content) == (unknown.status_code, unknown.content)
    assert len(email_sender.emails) == 1


def test_link_works_only_once(api_client: TestClient, email_sender: RecordingEmailSender) -> None:
    register(api_client)
    ask_for_reset(api_client)
    token = email_sender.read_last_token()

    assert choose_password(api_client, token).status_code == status.HTTP_200_OK
    repeated = choose_password(api_client, token, "another-password")

    assert repeated.status_code == status.HTTP_400_BAD_REQUEST
    assert log_in(api_client, ERIK_EMAIL, NEW_PASSWORD).status_code == status.HTTP_200_OK


def test_expired_link_is_rejected(
    api_client: TestClient, email_sender: RecordingEmailSender, database_session: Session
) -> None:
    register(api_client)
    ask_for_reset(api_client)
    database_session.execute(
        update(EmailActionToken).values(expires_at=get_current_time() - timedelta(seconds=1))
    )

    response = choose_password(api_client, email_sender.read_last_token())

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_new_link_cancels_the_previous_one(
    api_client: TestClient, email_sender: RecordingEmailSender
) -> None:
    register(api_client)
    ask_for_reset(api_client)
    first_token = email_sender.read_last_token()
    ask_for_reset(api_client)

    assert choose_password(api_client, first_token).status_code == status.HTTP_400_BAD_REQUEST
    second_reset = choose_password(api_client, email_sender.read_last_token())
    assert second_reset.status_code == status.HTTP_200_OK


@pytest.mark.parametrize("token", ["", "invented", "ñ 🎲"])
def test_invented_link_is_rejected(api_client: TestClient, token: str) -> None:
    assert choose_password(api_client, token).status_code == status.HTTP_400_BAD_REQUEST


def test_invalid_password_does_not_waste_the_link(
    api_client: TestClient, email_sender: RecordingEmailSender
) -> None:
    register(api_client)
    ask_for_reset(api_client)
    token = email_sender.read_last_token()

    rejected = choose_password(api_client, token, "short")

    assert list(rejected.json()["field_errors"]) == ["password"]
    assert choose_password(api_client, token).status_code == status.HTTP_200_OK


def test_too_many_requests_are_blocked(
    api_client: TestClient, email_sender: RecordingEmailSender
) -> None:
    register(api_client)
    answers = [ask_for_reset(api_client).status_code for _ in range(MAXIMUM_REQUESTS + 1)]

    assert answers[-1] == status.HTTP_429_TOO_MANY_REQUESTS
    assert len(email_sender.emails) == MAXIMUM_REQUESTS


def test_email_failure_is_not_revealed(
    api_client: TestClient, email_sender: RecordingEmailSender
) -> None:
    register(api_client)
    email_sender.is_failing = True

    assert ask_for_reset(api_client).status_code == status.HTTP_202_ACCEPTED


def test_token_is_not_stored_as_it_is(
    api_client: TestClient, email_sender: RecordingEmailSender, database_session: Session
) -> None:
    register(api_client)
    ask_for_reset(api_client)
    saved_token = database_session.scalars(select(EmailActionToken)).one()

    assert saved_token.token_hash != email_sender.read_last_token()


def test_disabled_emails_are_explained_to_everyone(
    application: FastAPI, api_client: TestClient
) -> None:
    settings = Settings(
        _env_file=None,
        database_url="postgresql://localhost/app",
        email_delivery=EmailDelivery.DISABLED,
    )
    application.dependency_overrides[get_settings] = lambda: settings

    response = ask_for_reset(api_client, "nobody@example.com")

    assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
