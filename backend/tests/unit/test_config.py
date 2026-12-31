import pytest
from pydantic import ValidationError

from app.core.config import Settings

EXPECTED_URL = "postgresql+psycopg://user:password@host/games?sslmode=require"


@pytest.mark.parametrize(
    "provided_url",
    [
        "postgresql://user:password@host/games?sslmode=require",
        "postgres://user:password@host/games?sslmode=require",
        "postgresql+psycopg://user:password@host/games?sslmode=require",
        "  postgresql://user:password@host/games?sslmode=require\n",
    ],
)
def test_database_url_always_uses_the_psycopg_driver(provided_url: str) -> None:
    assert Settings(database_url=provided_url).database_url == EXPECTED_URL


@pytest.mark.parametrize("invalid_url", ["", "   ", "mysql://host/games", "host/games"])
def test_database_url_rejects_values_that_are_not_postgres(invalid_url: str) -> None:
    with pytest.raises(ValidationError):
        Settings(database_url=invalid_url)


def test_database_url_is_required(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    with pytest.raises(ValidationError):
        Settings()


def test_migrations_prefer_the_direct_connection() -> None:
    direct_url = "postgresql://user:password@direct-host/games"
    settings = Settings(database_url=EXPECTED_URL, database_url_unpooled=direct_url)

    assert settings.migration_database_url == "postgresql+psycopg://user:password@direct-host/games"


def test_migrations_use_the_app_connection_without_a_direct_one() -> None:
    settings = Settings(database_url=EXPECTED_URL, database_url_unpooled=None)

    assert settings.migration_database_url == EXPECTED_URL


def test_direct_connection_must_be_postgres() -> None:
    with pytest.raises(ValidationError):
        Settings(database_url=EXPECTED_URL, database_url_unpooled="")
