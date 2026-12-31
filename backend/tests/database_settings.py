from pydantic import model_validator
from pydantic_settings import SettingsConfigDict
from sqlalchemy import URL, make_url

from app.core.config import Settings, use_psycopg_driver

NEON_POOLER_SUFFIX = "-pooler"


def use_direct_host(url: URL) -> URL:
    """Neon reaches the same database through a pooled host and a direct one."""
    host_label, separator, domain = (url.host or "").lower().partition(".")
    return url.set(host=host_label.removesuffix(NEON_POOLER_SUFFIX) + separator + domain)


def identify_database(database_url: str) -> tuple[str | None, int | None, str | None]:
    url = use_direct_host(make_url(use_psycopg_driver(database_url)))
    return url.host, url.port, url.database


def build_isolated_database_url(database_url: str, schema_name: str) -> str:
    """The pooled host does not accept a search path, so tests use the direct one."""
    url = use_direct_host(make_url(use_psycopg_driver(database_url)))
    isolated_url = url.update_query_dict({"options": f"-csearch_path={schema_name},public"})
    return isolated_url.render_as_string(hide_password=False)


class DatabaseTestSettings(Settings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    test_database_url: str

    @model_validator(mode="after")
    def protect_the_app_database(self) -> "DatabaseTestSettings":
        if identify_database(self.test_database_url) == identify_database(self.database_url):
            raise ValueError("TEST_DATABASE_URL must not point to the same database as the app")
        return self
