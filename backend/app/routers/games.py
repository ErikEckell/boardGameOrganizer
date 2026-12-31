from typing import Annotated

from fastapi import APIRouter, Path, Query, Response, status

from app.core.enums import GameList
from app.routers.dependencies import DatabaseSession, LoggedInUser, OptionalUser
from app.schemas.game import (
    MAXIMUM_ID,
    MAXIMUM_SEARCH_LENGTH,
    ConfirmedNameForm,
    GameDetails,
    GameForm,
    GameNameMatches,
    GameNameText,
    GamePage,
    NewGameForm,
)
from app.services.games import (
    add_game,
    confirm_game_name,
    find_name_matches,
    get_game_details,
    list_games,
    update_game,
)

MAXIMUM_PAGE_NUMBER = 10_000

router = APIRouter(prefix="/games", tags=["games"])

GameId = Annotated[int, Path(ge=1, le=MAXIMUM_ID)]


@router.get("")
def read_games(
    database_session: DatabaseSession,
    user: OptionalUser,
    search: Annotated[str | None, Query(max_length=MAXIMUM_SEARCH_LENGTH)] = None,
    game_list: Annotated[GameList | None, Query(alias="list")] = None,
    page_number: Annotated[int, Query(alias="page", ge=1, le=MAXIMUM_PAGE_NUMBER)] = 1,
) -> GamePage:
    return list_games(database_session, user, search, game_list, page_number)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_game(
    form: NewGameForm, response: Response, database_session: DatabaseSession, user: LoggedInUser
) -> GameDetails:
    """Answers 200 instead of 201 when the game already existed."""
    game, is_new = add_game(database_session, user, form)
    if not is_new:
        response.status_code = status.HTTP_200_OK
    return game


@router.get("/name-matches")
def read_name_matches(
    name: GameNameText, database_session: DatabaseSession, user: LoggedInUser
) -> GameNameMatches:
    return find_name_matches(database_session, user, name)


@router.get("/{game_id}")
def read_game(
    game_id: GameId, database_session: DatabaseSession, user: OptionalUser
) -> GameDetails:
    return get_game_details(database_session, user, game_id)


@router.put("/{game_id}")
def edit_game(
    game_id: GameId, form: GameForm, database_session: DatabaseSession, user: LoggedInUser
) -> GameDetails:
    return update_game(database_session, user, game_id, form)


@router.post("/{game_id}/names")
def add_confirmed_name(
    game_id: GameId, form: ConfirmedNameForm, database_session: DatabaseSession, user: LoggedInUser
) -> GameDetails:
    return confirm_game_name(database_session, user, game_id, form)
