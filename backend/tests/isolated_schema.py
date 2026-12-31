import io
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

import psycopg
from alembic import command
from alembic.config import Config
from sqlalchemy import Connection, inspect, text

from app.db.session import build_engine

BACKEND_FOLDER = Path(__file__).parent.parent

EXTENSIONS = ("unaccent", "pg_trgm", "fuzzystrmatch")
EXTENSIONS_LOCK = 1


def write_migrations_as_sql() -> str:
    migration_script = io.StringIO()
    script_config = Config(BACKEND_FOLDER / "alembic.ini", output_buffer=migration_script)
    command.upgrade(script_config, "head", sql=True)
    return migration_script.getvalue()


@contextmanager
def create_isolated_schema(isolated_database_url: str) -> Iterator[Connection]:
    """Creates the schema with every table, and deletes it at the end.

    The database is far away, so the migrations travel together. test_migrations.py applies
    them one by one, as in production.
    """
    with build_engine(isolated_database_url).connect() as connection:
        schema_name = connection.scalar(
            text("SELECT split_part(current_setting('search_path'), ',', 1)")
        )
        # Other runs also see the public schema, so a table there would be shared by all of them.
        public_tables = inspect(connection).get_table_names(schema="public")
        assert public_tables == [], "Empty the public schema first"
        # Two workers creating the same extension at once would fail, so they take turns.
        create_extensions = "".join(
            f"CREATE EXTENSION IF NOT EXISTS {extension} WITH SCHEMA public;"
            for extension in EXTENSIONS
        )
        connection.commit()
        driver_connection = connection.connection.driver_connection
        assert isinstance(driver_connection, psycopg.Connection)
        driver_connection.execute(
            f"SELECT pg_advisory_xact_lock({EXTENSIONS_LOCK}); {create_extensions} COMMIT;"
            f'DROP SCHEMA IF EXISTS "{schema_name}" CASCADE; CREATE SCHEMA "{schema_name}";'
            "COMMIT;".encode()
        )
        driver_connection.execute(write_migrations_as_sql().encode())
        driver_connection.commit()
        try:
            yield connection
        finally:
            connection.rollback()
            connection.execute(text(f'DROP SCHEMA "{schema_name}" CASCADE'))
            connection.commit()
