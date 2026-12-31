from pydantic import model_validator
from pydantic_settings import SettingsConfigDict
from sqlalchemy import make_url

from app.core.config import Settings, use_psycopg_driver

NEON_POOLER_SUFFIX = "-pooler"


def identify_database(database_url: str) -> tuple[str, int | None, str | None]:
    """Pooled and direct Neon hosts reach the same database, so they must compare as equal."""
    url = make_url(use_psycopg_driver(database_url))
    host_label, separator, domain = (url.host or "").lower().partition(".")
    return (
        host_label.removesuffix(NEON_POOLER_SUFFIX) + separator + domain,
        url.port,
        url.database,
    )


class DatabaseTestSettings(Settings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    test_database_url: str

    @model_validator(mode="after")
    def protect_the_app_database(self) -> "DatabaseTestSettings":
        if identify_database(self.test_database_url) == identify_database(self.database_url):
            raise ValueError("TEST_DATABASE_URL must not point to the same database as the app")
        return self
