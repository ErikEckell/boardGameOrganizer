from collections.abc import Collection

from sqlalchemy import delete, exists, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.models.game_lists import GAME_LIST_MODELS
from app.models.user import User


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


def list_usernames_by_game(
    database_session: Session,
    game_list: GameList,
    user_ids: Collection[int],
    game_ids: Collection[int],
) -> dict[int, list[str]]:
    """Who has each game in the list."""
    model = GAME_LIST_MODELS[game_list]
    usernames_by_game: dict[int, list[str]] = {}
    for game_id, username in database_session.execute(
        select(model.game_id, User.username)
        .join(User, User.id == model.user_id)
        .where(model.user_id.in_(user_ids), model.game_id.in_(game_ids))
        .order_by(func.lower(User.username))
    ):
        usernames_by_game.setdefault(game_id, []).append(username)
    return usernames_by_game


def is_game_in_list(
    database_session: Session, game_list: GameList, user_id: int, game_id: int
) -> bool:
    model = GAME_LIST_MODELS[game_list]
    return bool(
        database_session.scalar(
            select(exists().where(model.user_id == user_id, model.game_id == game_id))
        )
    )
