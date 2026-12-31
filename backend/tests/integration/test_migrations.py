from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect


def test_models_and_migrations_describe_the_same_tables(
    database_engine: Engine, migration_config: Config
) -> None:
    command.check(migration_config)


def test_migrations_can_be_undone_and_applied_again(
    database_engine: Engine, migration_config: Config
) -> None:
    command.downgrade(migration_config, "base")
    try:
        assert inspect(database_engine).get_table_names() == ["alembic_version"]
    finally:
        command.upgrade(migration_config, "head")

    assert {"games", "users", "groups", "matches"} <= set(
        inspect(database_engine).get_table_names()
    )
