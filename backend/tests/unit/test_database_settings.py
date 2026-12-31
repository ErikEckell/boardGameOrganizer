import pytest
from pydantic import ValidationError

from tests.database_settings import DatabaseTestSettings

APP_URL = "postgresql://user:password@ep-app-123-pooler.sa-east-1.aws.neon.tech/games"


@pytest.mark.parametrize(
    "same_database_url",
    [
        APP_URL,
        APP_URL.replace("-pooler", ""),
        APP_URL.replace("postgresql://", "postgres://"),
        APP_URL.replace("user:password", "other:secret"),
        APP_URL.replace("ep-app", "EP-APP") + "?sslmode=require",
    ],
)
def test_tests_never_run_against_the_app_database(same_database_url: str) -> None:
    with pytest.raises(ValidationError):
        DatabaseTestSettings(database_url=APP_URL, test_database_url=same_database_url)


@pytest.mark.parametrize("invalid_url", ["", "   ", "sqlite:///games.db"])
def test_test_database_url_must_be_postgres(invalid_url: str) -> None:
    with pytest.raises(ValidationError):
        DatabaseTestSettings(database_url=APP_URL, test_database_url=invalid_url)


def test_a_different_neon_branch_is_accepted() -> None:
    test_url = APP_URL.replace("ep-app-123", "ep-test-456")
    settings = DatabaseTestSettings(database_url=APP_URL, test_database_url=test_url)
    assert settings.test_database_url == test_url


def test_validation_errors_do_not_reveal_the_password() -> None:
    with pytest.raises(ValidationError) as captured_error:
        DatabaseTestSettings(database_url=APP_URL, test_database_url=APP_URL)
    assert "password" not in str(captured_error.value)
