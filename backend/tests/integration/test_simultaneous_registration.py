from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy import Engine, delete
from sqlalchemy.orm import Session

from app.db.session import get_database_session
from app.models.authentication import RateLimitEvent
from app.models.user import Player, User
from app.routers.dependencies import get_optional_email_sender
from main import create_app
from tests.conftest import TEST_SERVER_URL
from tests.integration.helpers import register


@pytest.fixture
def client_with_real_connections(database_engine: Engine) -> Iterator[TestClient]:
    """Each request uses its own connection, so they really compete with each other."""

    def provide_database_session() -> Iterator[Session]:
        with Session(database_engine) as database_session:
            yield database_session

    application = create_app()
    application.dependency_overrides[get_database_session] = provide_database_session
    application.dependency_overrides[get_optional_email_sender] = lambda: None
    yield TestClient(application, base_url=TEST_SERVER_URL)
    with Session(database_engine) as database_session, database_session.begin():
        for table in (User, Player, RateLimitEvent):
            database_session.execute(delete(table))


def test_only_one_of_two_simultaneous_registrations_gets_the_username(
    client_with_real_connections: TestClient,
) -> None:
    with ThreadPoolExecutor() as executor:
        responses = executor.map(
            lambda form: register(client_with_real_connections, form[0], email=form[1]),
            [("Erik", "first@example.com"), ("erik", "second@example.com")],
        )

    assert sorted(response.status_code for response in responses) == [
        status.HTTP_201_CREATED,
        status.HTTP_422_UNPROCESSABLE_CONTENT,
    ]
