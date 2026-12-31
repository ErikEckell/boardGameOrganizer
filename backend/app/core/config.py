from functools import lru_cache

from pydantic import SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core.enums import EmailDelivery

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
    app_base_url: str = "http://localhost:5173"
    email_delivery: EmailDelivery = EmailDelivery.DISABLED
    email_sender_name: str = "Meeplario"
    bgg_api_token: SecretStr | None = None
    cron_secret: SecretStr | None = None
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 465
    smtp_user: str | None = None
    smtp_app_password: SecretStr | None = None

    @field_validator("database_url", "database_url_unpooled")
    @classmethod
    def normalize_database_url(cls, database_url: str | None) -> str | None:
        return use_psycopg_driver(database_url) if database_url is not None else None

    @field_validator("app_base_url")
    @classmethod
    def remove_final_slash(cls, app_base_url: str) -> str:
        return app_base_url.strip().rstrip("/")

    @field_validator("smtp_app_password")
    @classmethod
    def remove_password_spaces(cls, app_password: SecretStr | None) -> SecretStr | None:
        """Gmail shows the password in groups of four letters, but the spaces are not part of it."""
        if app_password is None:
            return None
        return SecretStr("".join(app_password.get_secret_value().split()))

    @model_validator(mode="after")
    def require_smtp_account(self) -> "Settings":
        has_account = self.smtp_user and self.smtp_app_password
        if self.email_delivery is EmailDelivery.SMTP and not has_account:
            raise ValueError("SMTP_USER and SMTP_APP_PASSWORD are needed to send emails")
        return self

    @property
    def migration_database_url(self) -> str:
        """Neon recommends a direct connection to change the database structure."""
        return self.database_url_unpooled or self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()
