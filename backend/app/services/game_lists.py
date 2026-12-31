from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.core.errors import ConflictError, NotFoundError
from app.crud.game_lists import add_game_to_list, is_game_in_list, remove_game_from_list
from app.crud.games import find_game
from app.models.user import User


def put_game_in_list(
    database_session: Session, game_list: GameList, user_id: int, game_id: int
) -> None:
    """A game is wished until it is owned, so it is never in both lists."""
    if game_list is GameList.WISHLIST and is_game_in_list(
        database_session, GameList.COLLECTION, user_id, game_id
    ):
        raise ConflictError("Ya tienes este juego.")
    if game_list is GameList.COLLECTION:
        remove_game_from_list(database_session, GameList.WISHLIST, user_id, game_id)
    add_game_to_list(database_session, game_list, user_id, game_id)


def add_to_list(database_session: Session, user: User, game_id: int, game_list: GameList) -> None:
    if find_game(database_session, game_id) is None:
        raise NotFoundError("No encontramos este juego.")
    put_game_in_list(database_session, game_list, user.id, game_id)
    database_session.commit()


def remove_from_list(
    database_session: Session, user: User, game_id: int, game_list: GameList
) -> None:
    remove_game_from_list(database_session, game_list, user.id, game_id)
    database_session.commit()
