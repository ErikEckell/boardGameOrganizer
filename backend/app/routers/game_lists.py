from fastapi import APIRouter, status

from app.core.enums import GameList
from app.routers.dependencies import DatabaseSession, LoggedInUser
from app.routers.games import GameId
from app.services.game_lists import add_to_list, remove_from_list

router = APIRouter(prefix="/games/{game_id}/lists/{game_list}", tags=["game lists"])


@router.put("", status_code=status.HTTP_204_NO_CONTENT)
def put_in_list(
    game_id: GameId, game_list: GameList, database_session: DatabaseSession, user: LoggedInUser
) -> None:
    add_to_list(database_session, user, game_id, game_list)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_from_list(
    game_id: GameId, game_list: GameList, database_session: DatabaseSession, user: LoggedInUser
) -> None:
    remove_from_list(database_session, user, game_id, game_list)
