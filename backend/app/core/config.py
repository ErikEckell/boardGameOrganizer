from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

SQLALCHEMY_POSTGRES_SCHEME = "postgresql+psycopg://"
PROVIDER_POSTGRES_SCHEMES = ("postgresql://", "postgres://")


def use_psycopg_driver(database_url: str) -> str:
    """Neon gives plain Postgres URLs, but SQLAlchemy needs the driver name in them."""
    trimmed_url = database_url.strip()
    if trimmed_url.startswith(SQLALCHEMY_POSTGRES_SCHEME):
        return trimmed_url
    for provider_scheme in PROVIDER_POSTGRES_SCHEMES:
        if trimmed_url.startswith(provider_scheme):
            return SQLALCHEMY_POSTGRES_SCHEME + trimmed_url.removeprefix(provider_scheme)
    raise ValueError("The database URL must be a Postgres connection URL")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

    database_url: str
    database_url_unpooled: str | None = None

    @field_validator("database_url", "database_url_unpooled")
    @classmethod
    def normalize_database_url(cls, database_url: str | None) -> str | None:
        return use_psycopg_driver(database_url) if database_url is not None else None

    @property
    def migration_database_url(self) -> str:
        """Neon recommends a direct connection to change the database structure."""
        return self.database_url_unpooled or self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()
