from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.core.config import use_psycopg_driver
from app.db.session import build_engine, get_database_session
from main import create_app
from tests.database_settings import DatabaseTestSettings

BACKEND_FOLDER = Path(__file__).parent.parent


@pytest.fixture(scope="session")
def database_url() -> str:
    return use_psycopg_driver(DatabaseTestSettings().test_database_url)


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
def api_client(database_session: Session) -> Iterator[TestClient]:
    application = create_app()
    application.dependency_overrides[get_database_session] = lambda: database_session
    with TestClient(application) as client:
        yield client
