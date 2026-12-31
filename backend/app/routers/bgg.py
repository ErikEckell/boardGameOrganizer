import hmac
import time
from typing import Annotated

from fastapi import APIRouter, Header, Query, Response, status

from app.core.errors import ForbiddenError
from app.routers.dependencies import (
    AppSettings,
    DatabaseSession,
    LoggedInUser,
    OptionalBggClient,
)
from app.routers.games import MAXIMUM_PAGE_NUMBER, GameId
from app.schemas.bgg import (
    BggAddition,
    BggAvailability,
    BggConfirmations,
    BggLinkForm,
    BggSearchPage,
    NewBggGameForm,
    PendingLinksReport,
)
from app.schemas.game import GameDetails, GameNameText
from app.services import bgg_links as bgg_link_service
from app.services.bgg_pending_links import check_pending_games

AUTHORIZATION_PREFIX = "Bearer "

router = APIRouter(prefix="/bgg", tags=["bgg"])
links_router = APIRouter(prefix="/games/{game_id}/bgg-link", tags=["bgg"])
scheduled_tasks_router = APIRouter(prefix="/scheduled-tasks", tags=["scheduled tasks"])


@router.get("/availability")
def read_availability(client: OptionalBggClient) -> BggAvailability:
    return BggAvailability(is_available=client is not None)


@router.get("/games")
def search_games(
    search: Annotated[GameNameText, Query()],
    database_session: DatabaseSession,
    user: LoggedInUser,
    client: OptionalBggClient,
    page_number: Annotated[int, Query(alias="page", ge=1, le=MAXIMUM_PAGE_NUMBER)] = 1,
) -> BggSearchPage:
    return bgg_link_service.search_bgg(database_session, user, client, search, page_number)


@router.post("/games")
def add_game(
    form: NewBggGameForm,
    database_session: DatabaseSession,
    user: LoggedInUser,
    client: OptionalBggClient,
) -> BggAddition:
    return bgg_link_service.add_bgg_game(database_session, user, client, form)


@router.get("/confirmations")
def read_confirmations(database_session: DatabaseSession, user: LoggedInUser) -> BggConfirmations:
    return bgg_link_service.list_confirmations(database_session, user)


@links_router.put("")
def link_with_bgg(
    game_id: GameId,
    form: BggLinkForm,
    database_session: DatabaseSession,
    user: LoggedInUser,
    client: OptionalBggClient,
) -> GameDetails:
    """The answer can be another game, when that one already existed and both became one."""
    return bgg_link_service.confirm_link(database_session, user, client, game_id, form.bgg_id)


@links_router.delete("")
def undo_link(
    game_id: GameId, database_session: DatabaseSession, user: LoggedInUser
) -> GameDetails:
    return bgg_link_service.undo_link(database_session, user, game_id)


@links_router.post("/acceptance", status_code=status.HTTP_204_NO_CONTENT)
def accept_link(game_id: GameId, database_session: DatabaseSession, user: LoggedInUser) -> None:
    bgg_link_service.accept_link(database_session, user, game_id)


@links_router.post("/dismissal", status_code=status.HTTP_204_NO_CONTENT)
def dismiss_candidates(
    game_id: GameId, database_session: DatabaseSession, user: LoggedInUser
) -> None:
    bgg_link_service.dismiss_candidates(database_session, user, game_id)


@scheduled_tasks_router.get("/bgg-links")
def run_bgg_links(
    response: Response,
    database_session: DatabaseSession,
    settings: AppSettings,
    client: OptionalBggClient,
    authorization: Annotated[str, Header()] = "",
) -> PendingLinksReport:
    """Vercel calls it once a day, with the secret in the header."""
    secret = settings.cron_secret.get_secret_value() if settings.cron_secret else ""
    expected_header = f"{AUTHORIZATION_PREFIX}{secret}".encode()
    if not secret or not hmac.compare_digest(authorization.encode(), expected_header):
        raise ForbiddenError("No tienes permiso para esto.")
    response.headers["Cache-Control"] = "no-store"
    started_at = time.monotonic()
    return check_pending_games(
        database_session,
        client,
        sleep=time.sleep,
        get_elapsed_seconds=lambda: time.monotonic() - started_at,
    )
