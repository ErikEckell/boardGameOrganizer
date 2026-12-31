"""API for the browser tests in `e2e/`, with an empty schema of the test database.

Usage: python -m tests.browser_server
"""

import os

import uvicorn

from app.core.enums import EmailDelivery
from tests.database_settings import DatabaseTestSettings, build_isolated_database_url
from tests.isolated_schema import create_isolated_schema

HOST = "127.0.0.1"
PORT = 8000


def main() -> None:
    schema_name = f"test_{os.environ.get('TEST_RUN_NAME', 'local')}_browser"
    database_url = build_isolated_database_url(
        DatabaseTestSettings().test_database_url, schema_name
    )
    os.environ["DATABASE_URL"] = database_url
    os.environ["EMAIL_DELIVERY"] = EmailDelivery.DISABLED
    os.environ["BGG_TOKEN"] = ""
    with create_isolated_schema(database_url):
        uvicorn.run("main:app", host=HOST, port=PORT, log_level="warning")


if __name__ == "__main__":
    main()
