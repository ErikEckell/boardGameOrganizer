from collections.abc import Iterator

from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.session import build_engine, get_database_session
from main import create_app

UNREACHABLE_DATABASE_URL = "postgresql+psycopg://user:secret-password@127.0.0.1:1/games"


def provide_unreachable_database_session() -> Iterator[Session]:
    with Session(build_engine(UNREACHABLE_DATABASE_URL)) as database_session:
        yield database_session


def test_health_reports_an_available_database(api_client: TestClient) -> None:
    response = api_client.get("/api/health")

    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"database": "available"}


def test_health_reports_an_unreachable_database_without_leaking_details() -> None:
    application = create_app()
    application.dependency_overrides[get_database_session] = provide_unreachable_database_session

    response = TestClient(application).get("/api/health")

    assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    assert response.json() == {"database": "unavailable"}


def test_health_only_exists_under_the_api_prefix(api_client: TestClient) -> None:
    assert api_client.get("/health").status_code == status.HTTP_404_NOT_FOUND
