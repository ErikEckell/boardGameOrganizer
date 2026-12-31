from sqlalchemy.orm import Session

from app.core.errors import ConflictError, NotFoundError
from app.crud.game_merging import (
    move_expansions,
    move_list_entries,
    move_matches,
    move_names,
    move_reviews,
)
from app.crud.games import delete_game, lock_games


def merge_games(database_session: Session, repeated_id: int, kept_id: int) -> None:
    """Turns two copies of a game into one, keeping the lists, reviews and matches of both.

    Does not commit, so either everything moves or nothing changes.
    """
    if repeated_id == kept_id:
        raise ConflictError("Es el mismo juego.")
    if lock_games(database_session, [repeated_id, kept_id]) != {repeated_id, kept_id}:
        raise NotFoundError("No encontramos uno de los dos juegos.")
    move_list_entries(database_session, repeated_id, kept_id)
    move_reviews(database_session, repeated_id, kept_id)
    move_matches(database_session, repeated_id, kept_id)
    move_expansions(database_session, repeated_id, kept_id)
    move_names(database_session, repeated_id, kept_id)
    delete_game(database_session, repeated_id)
    database_session.expire_all()
