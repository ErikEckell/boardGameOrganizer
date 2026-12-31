"""The daily task that completes the games added by hand."""

from collections.abc import Callable
from enum import StrEnum

from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import BggLinkStatus
from app.crud.bgg_links import (
    PendingGameRow,
    list_due_game_rows,
    lock_pending_link,
    map_game_ids_by_bgg_id,
)
from app.integrations.bgg.client import BggClient, BggUnavailableError
from app.schemas.bgg import PendingLinksReport
from app.services.bgg_links import RETRY_DELAYS, ask_creator, link_game
from app.services.bgg_matching import (
    can_be_same_players,
    find_identical_results,
    find_similar_results,
    prefer_same_year,
)

MAXIMUM_GAMES_PER_RUN = 8
MAXIMUM_CANDIDATES = 8
SECONDS_BETWEEN_REQUESTS = 5
# The task ends before Vercel stops it. What is left waits until the next day.
MAXIMUM_RUN_SECONDS = 45


class LinkResult(StrEnum):
    LINKED = "linked"
    ASKED = "asked"
    NOT_FOUND = "not_found"
    CHANGED_MEANWHILE = "changed_meanwhile"


def check_pending_game(
    database_session: Session, client: BggClient, row: PendingGameRow, wait: Callable[[], None]
) -> LinkResult:
    """BGG is asked first, so nobody waits for its answers to change the game."""
    game_id, name = row.game.id, row.name
    results = client.search(name)
    identical_results = prefer_same_year(
        row.game.year_published, find_identical_results(name, results)
    )
    is_unique = len(identical_results) == 1
    possible_results = (identical_results or find_similar_results(name, results))[
        :MAXIMUM_CANDIDATES
    ]
    if possible_results:
        wait()
    candidates = client.get_games([result.bgg_id for result in possible_results])
    link = lock_pending_link(database_session, game_id)
    if link is None or link.status is not BggLinkStatus.PENDING:
        return LinkResult.CHANGED_MEANWHILE
    link.attempt_count += 1
    link.last_attempt_at = get_current_time()
    if not candidates:
        return LinkResult.NOT_FOUND
    is_in_catalog = bool(
        map_game_ids_by_bgg_id(database_session, [candidate.bgg_id for candidate in candidates])
    )
    if is_unique and not is_in_catalog and can_be_same_players(row.game, candidates[0]):
        link_game(database_session, row.game, candidates[0], is_accepted=False)
        return LinkResult.LINKED
    ask_creator(database_session, game_id, candidates)
    return LinkResult.ASKED


def check_pending_games(
    database_session: Session,
    client: BggClient | None,
    *,
    sleep: Callable[[float], None],
    get_elapsed_seconds: Callable[[], float],
) -> PendingLinksReport:
    """Each game is saved on its own, so a problem never loses what was already done."""
    if client is None:
        return PendingLinksReport(is_bgg_available=False)
    current_time = get_current_time()
    rows = list_due_game_rows(
        database_session,
        retry_dates=[current_time - delay for delay in RETRY_DELAYS],
        limit=MAXIMUM_GAMES_PER_RUN,
    )
    results: list[LinkResult] = []
    is_bgg_available = True
    for position, row in enumerate(rows):
        if get_elapsed_seconds() > MAXIMUM_RUN_SECONDS:
            break
        if position > 0:
            sleep(SECONDS_BETWEEN_REQUESTS)
        try:
            results.append(
                check_pending_game(
                    database_session, client, row, lambda: sleep(SECONDS_BETWEEN_REQUESTS)
                )
            )
            database_session.commit()
        except BggUnavailableError:
            # It is not the fault of the game, so the attempt does not count.
            database_session.rollback()
            is_bgg_available = False
            break
    return PendingLinksReport(
        linked=results.count(LinkResult.LINKED),
        asked=results.count(LinkResult.ASKED),
        not_found=results.count(LinkResult.NOT_FOUND),
        is_bgg_available=is_bgg_available,
    )
