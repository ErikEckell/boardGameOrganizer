from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, NullPool, create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings

DATABASE_CONNECT_TIMEOUT_SECONDS = 5


def build_engine(database_url: str) -> Engine:
    """Neon already pools connections, so the app must not keep its own pool.

    Prepared statements are disabled because a pooled connection can change
    between transactions.
    """
    return create_engine(
        database_url,
        poolclass=NullPool,
        connect_args={
            "connect_timeout": DATABASE_CONNECT_TIMEOUT_SECONDS,
            "prepare_threshold": None,
        },
    )


@lru_cache
def get_engine() -> Engine:
    return build_engine(get_settings().database_url)


def get_database_session() -> Iterator[Session]:
    with Session(get_engine()) as database_session:
        yield database_session
