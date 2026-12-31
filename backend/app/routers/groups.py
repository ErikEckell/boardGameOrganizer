from typing import Annotated, Literal

from fastapi import APIRouter, Path, Query, status

from app.core.enums import GameDifficulty, GameList, MatchMode
from app.routers.dependencies import (
    AppSettings,
    DatabaseSession,
    EmailSenderInUse,
    LoggedInUser,
    OptionalUser,
)
from app.routers.games import MAXIMUM_PAGE_NUMBER
from app.schemas.authentication import EmailForm
from app.schemas.game import (
    MAXIMUM_ID,
    MAXIMUM_PLAYERS,
    MAXIMUM_PLAYING_MINUTES,
    MAXIMUM_SEARCH_LENGTH,
)
from app.schemas.group import (
    GroupDetails,
    GroupForm,
    GroupGame,
    GroupGamePage,
    GroupInvite,
    GroupInvitePreview,
    GroupSummary,
)
from app.services import groups as group_service

router = APIRouter(prefix="/groups", tags=["groups"])
invites_router = APIRouter(prefix="/group-invites/{code}", tags=["groups"])
suggestions_router = APIRouter(prefix="/game-suggestions", tags=["groups"])

RowId = Annotated[int, Path(ge=1, le=MAXIMUM_ID)]
# Favorites are personal, so a group only shares these two.
SharedGameList = Literal[GameList.COLLECTION, GameList.WISHLIST]


@router.get("")
def read_groups(database_session: DatabaseSession, user: LoggedInUser) -> list[GroupSummary]:
    return group_service.list_groups(database_session, user)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_group(
    form: GroupForm, database_session: DatabaseSession, user: LoggedInUser
) -> GroupDetails:
    return group_service.create_group(database_session, user, form)


@router.get("/{group_id}")
def read_group(
    group_id: RowId, database_session: DatabaseSession, user: LoggedInUser
) -> GroupDetails:
    return group_service.get_group_details(database_session, user, group_id)


@router.patch("/{group_id}")
def rename_group(
    group_id: RowId, form: GroupForm, database_session: DatabaseSession, user: LoggedInUser
) -> GroupDetails:
    return group_service.rename_group(database_session, user, group_id, form)


@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_group(group_id: RowId, database_session: DatabaseSession, user: LoggedInUser) -> None:
    group_service.remove_group(database_session, user, group_id)


@router.delete("/{group_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_member(
    group_id: RowId, user_id: RowId, database_session: DatabaseSession, user: LoggedInUser
) -> None:
    group_service.remove_group_member(database_session, user, group_id, user_id)


@router.get("/{group_id}/games")
def read_group_games(
    group_id: RowId,
    database_session: DatabaseSession,
    user: LoggedInUser,
    game_list: Annotated[SharedGameList, Query(alias="list")] = GameList.COLLECTION,
    search: Annotated[str | None, Query(max_length=MAXIMUM_SEARCH_LENGTH)] = None,
    page_number: Annotated[int, Query(alias="page", ge=1, le=MAXIMUM_PAGE_NUMBER)] = 1,
) -> GroupGamePage:
    return group_service.list_group_games(
        database_session, user, group_id, game_list, search, page_number
    )


@router.post("/{group_id}/invite-link")
def get_invite_link(
    group_id: RowId, database_session: DatabaseSession, user: LoggedInUser
) -> GroupInvite:
    return group_service.get_invite_link(database_session, user, group_id)


@router.delete("/{group_id}/invite-link", status_code=status.HTTP_204_NO_CONTENT)
def cancel_invite_link(
    group_id: RowId, database_session: DatabaseSession, user: LoggedInUser
) -> None:
    group_service.cancel_invite_link(database_session, user, group_id)


@router.post("/{group_id}/email-invitations", status_code=status.HTTP_204_NO_CONTENT)
def send_invitation(
    group_id: RowId,
    form: EmailForm,
    database_session: DatabaseSession,
    user: LoggedInUser,
    email_sender: EmailSenderInUse,
    settings: AppSettings,
) -> None:
    group_service.send_group_invitation(
        database_session, user, group_id, form.email, email_sender, settings.app_base_url
    )


@invites_router.get("")
def read_invite(
    code: str, database_session: DatabaseSession, user: OptionalUser
) -> GroupInvitePreview:
    return group_service.preview_invite(database_session, user, code)


@invites_router.post("/join")
def join_group(code: str, database_session: DatabaseSession, user: LoggedInUser) -> GroupDetails:
    return group_service.join_group(database_session, user, code)


@suggestions_router.get("")
def read_suggestions(
    database_session: DatabaseSession,
    user: LoggedInUser,
    group_id: Annotated[int | None, Query(ge=1, le=MAXIMUM_ID)] = None,
    players: Annotated[int | None, Query(ge=1, le=MAXIMUM_PLAYERS)] = None,
    minutes: Annotated[int | None, Query(ge=1, le=MAXIMUM_PLAYING_MINUTES)] = None,
    mode: MatchMode | None = None,
    difficulty: GameDifficulty | None = None,
) -> list[GroupGame]:
    return group_service.suggest_games(
        database_session,
        user,
        group_id=group_id,
        player_count=players,
        available_minutes=minutes,
        match_mode=mode,
        difficulty=difficulty,
    )
