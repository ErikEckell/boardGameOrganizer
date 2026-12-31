import os
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine, inspect, text
from sqlalchemy.orm import Session

from app.db.session import build_engine, get_database_session
from app.integrations.email.senders import EmailDeliveryError, OutgoingEmail
from app.routers.dependencies import get_email_sender, get_optional_email_sender
from main import create_app
from tests.database_settings import DatabaseTestSettings, build_isolated_database_url

BACKEND_FOLDER = Path(__file__).parent.parent
TEST_SERVER_URL = "https://testserver"

ClientFactory = Callable[[], TestClient]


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
def database_url() -> Iterator[str]:
    """Each parallel worker gets an empty schema of its own, deleted at the end."""
    worker_name = os.environ.get("PYTEST_XDIST_WORKER", "single")
    schema_name = f"test_{os.environ.get('TEST_RUN_NAME', 'local')}_{worker_name}"
    test_database_url = DatabaseTestSettings().test_database_url
    isolated_url = build_isolated_database_url(test_database_url, schema_name)
    engine = build_engine(isolated_url)
    # Workers also see the public schema, so a table there would be shared by all of them.
    assert inspect(engine).get_table_names(schema="public") == [], "Empty the public schema first"
    with engine.begin() as connection:
        connection.execute(text(f'DROP SCHEMA IF EXISTS "{schema_name}" CASCADE'))
        connection.execute(text(f'CREATE SCHEMA "{schema_name}"'))
    yield isolated_url
    with engine.begin() as connection:
        connection.execute(text(f'DROP SCHEMA "{schema_name}" CASCADE'))


@pytest.fixture(scope="session")
def migration_config(database_url: str) -> Config:
    config = Config(BACKEND_FOLDER / "alembic.ini")
    config.attributes["database_url"] = database_url
    return config


@pytest.fixture(scope="session")
def database_engine(database_url: str, migration_config: Config) -> Engine:
    command.upgrade(migration_config, "head")
    return build_engine(database_url)


@pytest.fixture
def database_session(database_engine: Engine) -> Iterator[Session]:
    """Everything a test writes is undone at the end, so tests never affect each other."""
    with database_engine.connect() as connection:
        transaction = connection.begin()
        with Session(connection, join_transaction_mode="create_savepoint") as session:
            yield session
        transaction.rollback()


@pytest.fixture
def application(database_session: Session) -> FastAPI:
    test_application = create_app()
    test_application.dependency_overrides[get_database_session] = lambda: database_session
    test_application.dependency_overrides[get_optional_email_sender] = lambda: None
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
