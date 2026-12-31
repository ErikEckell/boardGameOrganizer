import os
from collections.abc import Callable, Iterator

import pytest
from alembic.config import Config
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Connection, Engine
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.security import create_token, hash_token
from app.db.session import build_engine, get_database_session
from app.integrations.email.senders import EmailDeliveryError, OutgoingEmail
from app.models.authentication import LoginSession
from app.models.user import Player, User
from app.routers.dependencies import (
    SESSION_COOKIE_NAME,
    get_bgg_client,
    get_email_sender,
    get_optional_email_sender,
)
from app.services.authentication import LOGIN_SESSION_DURATION
from main import create_app
from tests.database_settings import DatabaseTestSettings, build_isolated_database_url
from tests.isolated_schema import BACKEND_FOLDER, create_isolated_schema

TEST_SERVER_URL = "https://testserver"

ClientFactory = Callable[[], TestClient]


class Member(TestClient):
    """The browser of a person who has already logged in."""

    user_id: int
    player_id: int


MemberFactory = Callable[[str], Member]


class RecordingEmailSender:
    """Keeps emails in memory, so tests can read them and nothing is really sent."""

    def __init__(self) -> None:
        self.emails: list[OutgoingEmail] = []
        self.is_failing = False

    def send(self, email: OutgoingEmail) -> None:
        if self.is_failing:
            raise EmailDeliveryError
        self.emails.append(email)


@pytest.fixture(scope="session")
def database_url() -> str:
    """Each parallel worker uses a schema of its own."""
    worker_name = os.environ.get("PYTEST_XDIST_WORKER", "single")
    schema_name = f"test_{os.environ.get('TEST_RUN_NAME', 'local')}_{worker_name}"
    return build_isolated_database_url(DatabaseTestSettings().test_database_url, schema_name)


@pytest.fixture(scope="session")
def migration_config(database_url: str) -> Config:
    config = Config(BACKEND_FOLDER / "alembic.ini")
    config.attributes["database_url"] = database_url
    return config


@pytest.fixture(scope="session")
def database_connection(database_url: str) -> Iterator[Connection]:
    """All tests share one connection, because the database is far away."""
    with create_isolated_schema(database_url) as connection:
        yield connection


@pytest.fixture(scope="session")
def database_engine(database_url: str, database_connection: Connection) -> Engine:
    """For the few tests that need several connections at once."""
    return build_engine(database_url)


@pytest.fixture
def database_session(database_connection: Connection) -> Iterator[Session]:
    """Everything a test writes is undone at the end, so tests never affect each other."""
    transaction = database_connection.begin()
    with Session(database_connection, join_transaction_mode="create_savepoint") as session:
        yield session
    transaction.rollback()


@pytest.fixture
def application(database_session: Session) -> FastAPI:
    def provide_database_session() -> Iterator[Session]:
        try:
            yield database_session
        finally:
            # As in the real app, what a request did not commit is lost, even if it failed.
            database_session.rollback()

    test_application = create_app()
    test_application.dependency_overrides[get_database_session] = provide_database_session
    test_application.dependency_overrides[get_optional_email_sender] = lambda: None
    # The token of whoever runs the tests is real, but no test may use it.
    test_application.dependency_overrides[get_bgg_client] = lambda: None
    return test_application


@pytest.fixture
def create_client(application: FastAPI) -> ClientFactory:
    """Each client keeps its own cookies, like a different person's browser."""
    return lambda: TestClient(application, base_url=TEST_SERVER_URL)


@pytest.fixture
def api_client(create_client: ClientFactory) -> TestClient:
    return create_client()


@pytest.fixture
def email_sender(application: FastAPI) -> RecordingEmailSender:
    """Receives the emails that people ask for."""
    sender = RecordingEmailSender()
    application.dependency_overrides[get_email_sender] = lambda: sender
    return sender


@pytest.fixture
def automatic_email_sender(application: FastAPI) -> RecordingEmailSender:
    """Receives the emails that the app sends on its own, such as the welcome one."""
    sender = RecordingEmailSender()
    application.dependency_overrides[get_optional_email_sender] = lambda: sender
    return sender


@pytest.fixture
def create_member(application: FastAPI, database_session: Session) -> MemberFactory:
    """Saves the account directly, because registering through the API needs many more queries."""

    def create(username: str) -> Member:
        session_token = create_token()
        user = User(
            username=username,
            email=f"{username.lower()}@example.com",
            password_hash="not used",
            player=Player(),
        )
        database_session.add(
            LoginSession(
                user=user,
                token_hash=hash_token(session_token),
                expires_at=get_current_time() + LOGIN_SESSION_DURATION,
            )
        )
        database_session.commit()
        member = Member(application, base_url=TEST_SERVER_URL)
        member.cookies.set(SESSION_COOKIE_NAME, session_token)
        member.user_id = user.id
        member.player_id = user.player_id
        return member

    return create


@pytest.fixture
def ana(create_member: MemberFactory) -> Member:
    return create_member("ana")


@pytest.fixture
def erik(create_member: MemberFactory) -> Member:
    return create_member("erik")
