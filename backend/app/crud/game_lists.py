from sqlalchemy import delete, exists, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.models.game_lists import GAME_LIST_MODELS


def add_game_to_list(
    database_session: Session, game_list: GameList, user_id: int, game_id: int
) -> None:
    """Adding a game that is already there changes nothing, also when it happens twice at once."""
    database_session.execute(
        insert(GAME_LIST_MODELS[game_list])
        .values(user_id=user_id, game_id=game_id)
        .on_conflict_do_nothing()
    )


def remove_game_from_list(
    database_session: Session, game_list: GameList, user_id: int, game_id: int
) -> None:
    model = GAME_LIST_MODELS[game_list]
    database_session.execute(
        delete(model).where(model.user_id == user_id, model.game_id == game_id)
    )


def is_game_in_list(
    database_session: Session, game_list: GameList, user_id: int, game_id: int
) -> bool:
    model = GAME_LIST_MODELS[game_list]
    return bool(
        database_session.scalar(
            select(exists().where(model.user_id == user_id, model.game_id == game_id))
        )
    )
