from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.core.config import use_psycopg_driver
from app.db.session import build_engine, get_database_session
from main import create_app
from tests.database_settings import DatabaseTestSettings


@pytest.fixture(scope="session")
def database_engine() -> Engine:
    test_database_url = DatabaseTestSettings().test_database_url
    return build_engine(use_psycopg_driver(test_database_url))


@pytest.fixture
def api_client(database_engine: Engine) -> Iterator[TestClient]:
    def provide_test_database_session() -> Iterator[Session]:
        with Session(database_engine) as database_session:
            yield database_session

    application = create_app()
    application.dependency_overrides[get_database_session] = provide_test_database_session
    with TestClient(application) as client:
        yield client
