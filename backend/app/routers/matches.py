from typing import Annotated

from fastapi import APIRouter, Query, status

from app.routers.dependencies import DatabaseSession, LoggedInUser
from app.routers.games import MAXIMUM_PAGE_NUMBER
from app.routers.groups import RowId
from app.schemas.game import MAXIMUM_ID, MAXIMUM_SEARCH_LENGTH, GamePage
from app.schemas.match import AvailablePlayer, MatchForm, MatchPage, MatchSummary
from app.services import matches as match_service

router = APIRouter(prefix="/matches", tags=["matches"])
options_router = APIRouter(prefix="/match-options", tags=["matches"])

OptionalRowId = Annotated[int | None, Query(ge=1, le=MAXIMUM_ID)]


@router.get("")
def read_matches(
    database_session: DatabaseSession,
    user: LoggedInUser,
    group_id: OptionalRowId = None,
    game_id: OptionalRowId = None,
    page_number: Annotated[int, Query(alias="page", ge=1, le=MAXIMUM_PAGE_NUMBER)] = 1,
) -> MatchPage:
    return match_service.list_match_page(database_session, user, group_id, game_id, page_number)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_match(
    form: MatchForm, database_session: DatabaseSession, user: LoggedInUser
) -> MatchSummary:
    return match_service.add_match(database_session, user, form)


@router.get("/{match_id}")
def read_match(
    match_id: RowId, database_session: DatabaseSession, user: LoggedInUser
) -> MatchSummary:
    return match_service.get_match(database_session, user, match_id)


@router.put("/{match_id}")
def edit_match(
    match_id: RowId, form: MatchForm, database_session: DatabaseSession, user: LoggedInUser
) -> MatchSummary:
    return match_service.update_match(database_session, user, match_id, form)


@router.delete("/{match_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_match(match_id: RowId, database_session: DatabaseSession, user: LoggedInUser) -> None:
    match_service.remove_match(database_session, user, match_id)


@options_router.get("/games")
def read_available_games(
    database_session: DatabaseSession,
    user: LoggedInUser,
    group_id: OptionalRowId = None,
    search: Annotated[str | None, Query(max_length=MAXIMUM_SEARCH_LENGTH)] = None,
) -> GamePage:
    return match_service.list_available_games(database_session, user, group_id, search)


@options_router.get("/players")
def read_available_players(
    database_session: DatabaseSession, user: LoggedInUser, group_id: OptionalRowId = None
) -> list[AvailablePlayer]:
    return match_service.list_available_players(database_session, user, group_id)
