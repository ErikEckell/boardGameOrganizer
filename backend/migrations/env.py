from alembic import context

from app.core.config import get_settings
from app.db.base import Base
from app.db.session import build_engine
from app.models import authentication, bgg_link, game, game_lists, group, match, review, user  # noqa: F401  (registers their tables)

# Tests pass their own database here, so they never migrate the one the app uses.
DATABASE_URL_ATTRIBUTE = "database_url"


def run_migrations() -> None:
    database_url = (
        context.config.attributes.get(DATABASE_URL_ATTRIBUTE)
        or get_settings().migration_database_url
    )
    with build_engine(database_url).connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()


def write_migrations_as_sql() -> None:
    """Used by "alembic upgrade head --sql", which prints the changes without applying them."""
    context.configure(dialect_name="postgresql", target_metadata=Base.metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    write_migrations_as_sql()
else:
    run_migrations()
