from dataclasses import replace
from datetime import timedelta

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import RateLimitedAction
from app.models.authentication import LoginSession, RateLimitEvent
from app.models.user import User
from app.services.rate_limits import RATE_LIMITS
from tests.conftest import ClientFactory
from tests.integration.helpers import VALID_PASSWORD, log_in, register

MAXIMUM_LOGIN_ATTEMPTS = 2


@pytest.fixture
def low_login_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    """The same rule with fewer attempts, so the test does not repeat the login ten times."""
    login_limit = replace(
        RATE_LIMITS[RateLimitedAction.LOGIN], maximum_attempts=MAXIMUM_LOGIN_ATTEMPTS
    )
    monkeypatch.setitem(RATE_LIMITS, RateLimitedAction.LOGIN, login_limit)


def test_registration_creates_the_account_and_logs_in(api_client: TestClient) -> None:
    response = register(api_client, "Erik.E", email="  Erik@Example.COM ")

    assert response.status_code == status.HTTP_201_CREATED
    assert response.json()["username"] == "Erik.E"
    assert response.json()["email"] == "erik@example.com"
    assert api_client.get("/api/auth/me").json() == response.json()


def test_session_cookie_is_protected(api_client: TestClient) -> None:
    cookie = register(api_client).headers["set-cookie"].lower()

    assert "httponly" in cookie
    assert "secure" in cookie
    assert "samesite=lax" in cookie


def test_password_and_session_are_never_stored_as_they_are(
    api_client: TestClient, database_session: Session
) -> None:
    register(api_client)
    user = database_session.scalars(select(User)).one()
    login_session = database_session.scalars(select(LoginSession)).one()

    assert VALID_PASSWORD not in user.password_hash
    assert login_session.token_hash != api_client.cookies["session"]


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("username", ""),
        ("username", "ab"),
        ("username", "a" * 21),
        ("username", "con espacio"),
        ("username", "josé"),
        ("username", "erik@example.com"),
        ("email", ""),
        ("email", "sin-arroba"),
        ("email", f"{'a' * 64}@{'b' * 250}.com"),
        ("password", ""),
        ("password", "a" * 7),
        ("password", "a" * 129),
    ],
)
def test_registration_explains_each_invalid_field(
    api_client: TestClient, field: str, value: str
) -> None:
    response = register(api_client, **{"email": "erik@example.com", field: value})

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert list(response.json()["field_errors"]) == [field]


@pytest.mark.parametrize("email", ["", "sin-arroba"])
def test_invalid_email_is_explained_with_an_example(api_client: TestClient, email: str) -> None:
    response = register(api_client, email=email)

    assert "nombre@ejemplo.com" in response.json()["field_errors"]["email"]


def test_errors_never_repeat_the_password(api_client: TestClient) -> None:
    response = register(api_client, email="sin-arroba", password="secreta")

    assert "secreta" not in response.text


@pytest.mark.parametrize("username", ["abc", "a" * 20, "a.b_1"])
def test_registration_accepts_usernames_at_the_limits(
    api_client: TestClient, username: str
) -> None:
    assert register(api_client, username).status_code == status.HTTP_201_CREATED


@pytest.mark.parametrize("password", ["a" * 8, "a" * 128, "contraseña con ñ 🎲"])
def test_password_limits_and_symbols_work_to_log_in(api_client: TestClient, password: str) -> None:
    register(api_client, "erik", password=password)

    assert log_in(api_client, "erik@example.com", password).status_code == status.HTTP_200_OK


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"username": "ERIK", "email": "other@example.com"}, "username"),
        ({"username": "other", "email": "ERIK@example.com"}, "email"),
    ],
)
def test_duplicates_are_rejected_ignoring_capital_letters(
    api_client: TestClient, changes: dict[str, str], field: str
) -> None:
    register(api_client, "erik")

    response = api_client.post("/api/auth/register", json={"password": VALID_PASSWORD, **changes})

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert list(response.json()["field_errors"]) == [field]


def test_login_works_with_any_capital_letters_in_the_email(api_client: TestClient) -> None:
    register(api_client)

    assert log_in(api_client, "ERIK@example.com").status_code == status.HTTP_200_OK


def test_wrong_password_and_unknown_email_look_the_same(create_client: ClientFactory) -> None:
    client = create_client()
    register(client)

    wrong_password = log_in(client, "erik@example.com", "wrong-password")
    unknown_email = log_in(client, "nobody@example.com")

    assert wrong_password.status_code == status.HTTP_401_UNAUTHORIZED
    assert wrong_password.json() == unknown_email.json()


@pytest.mark.usefixtures("low_login_limit")
def test_login_is_blocked_after_too_many_failures(
    api_client: TestClient, database_session: Session
) -> None:
    register(api_client)
    for _ in range(MAXIMUM_LOGIN_ATTEMPTS):
        response = log_in(api_client, "erik@example.com", "wrong-password")
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    blocked = log_in(api_client, "erik@example.com")
    assert blocked.status_code == status.HTTP_429_TOO_MANY_REQUESTS

    window = RATE_LIMITS[RateLimitedAction.LOGIN].window
    database_session.execute(update(RateLimitEvent).values(created_at=get_current_time() - window))
    assert log_in(api_client, "erik@example.com").status_code == status.HTTP_200_OK


@pytest.mark.usefixtures("low_login_limit")
def test_changing_address_does_not_avoid_the_limit_of_an_account(api_client: TestClient) -> None:
    register(api_client)
    for attempt in range(MAXIMUM_LOGIN_ATTEMPTS):
        api_client.headers["x-real-ip"] = f"10.0.0.{attempt}"
        log_in(api_client, "erik@example.com", "wrong-password")
    api_client.headers["x-real-ip"] = "10.0.1.1"

    response = log_in(api_client, "erik@example.com")

    assert response.status_code == status.HTTP_429_TOO_MANY_REQUESTS


def test_private_data_needs_a_session(api_client: TestClient) -> None:
    assert api_client.get("/api/auth/me").status_code == status.HTTP_401_UNAUTHORIZED
    api_client.cookies["session"] = "invented"
    assert api_client.get("/api/auth/me").status_code == status.HTTP_401_UNAUTHORIZED


def test_expired_session_is_rejected(api_client: TestClient, database_session: Session) -> None:
    register(api_client)
    database_session.execute(
        update(LoginSession).values(expires_at=get_current_time() - timedelta(seconds=1))
    )

    assert api_client.get("/api/auth/me").status_code == status.HTTP_401_UNAUTHORIZED


def test_logout_ends_only_this_session_and_can_be_repeated(create_client: ClientFactory) -> None:
    phone, computer = create_client(), create_client()
    register(phone)
    log_in(computer, "erik@example.com")
    stolen_token = phone.cookies["session"]

    assert phone.post("/api/auth/logout").status_code == status.HTTP_204_NO_CONTENT
    assert phone.post("/api/auth/logout").status_code == status.HTTP_204_NO_CONTENT

    phone.cookies["session"] = stolen_token
    assert phone.get("/api/auth/me").status_code == status.HTTP_401_UNAUTHORIZED
    assert computer.get("/api/auth/me").status_code == status.HTTP_200_OK


def test_username_can_change_even_only_in_capital_letters(api_client: TestClient) -> None:
    register(api_client, "erik")

    response = api_client.patch("/api/auth/me", json={"username": "Erik"})

    assert response.json()["username"] == "Erik"


def test_username_cannot_change_to_a_taken_one(create_client: ClientFactory) -> None:
    register(create_client(), "ana")
    client = create_client()
    register(client, "erik")

    response = client.patch("/api/auth/me", json={"username": "ANA"})

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert client.get("/api/auth/me").json()["username"] == "erik"


@pytest.mark.parametrize(("username", "expected"), [("ERIK", False), ("libre", True)])
def test_username_availability(api_client: TestClient, username: str, expected: bool) -> None:
    register(api_client, "erik")

    response = api_client.get("/api/auth/username-availability", params={"username": username})

    assert response.json() == {"is_available": expected}


def test_availability_of_an_invalid_username_explains_the_problem(api_client: TestClient) -> None:
    response = api_client.get("/api/auth/username-availability", params={"username": "a"})

    assert response.json()["field_errors"] == {"username": "Usa entre 3 y 20 caracteres."}
