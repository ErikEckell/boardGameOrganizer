from collections.abc import Collection, Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import and_, delete, exists, func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.enums import BggLinkStatus, GameNameKind, GameNameSource
from app.integrations.bgg.parser import BggMechanic
from app.models.bgg_link import (
    BggCandidate,
    BggLinkCandidate,
    BggPendingLink,
    HandWrittenDetails,
)
from app.models.game import Game, GameMechanic, GameName, Mechanic


@dataclass(frozen=True)
class PendingGameRow:
    game: Game
    name: str
    link: BggPendingLink


@dataclass(frozen=True)
class CandidateRow:
    game_id: int
    bgg_id: int
    name: str
    year_published: int | None
    thumbnail_url: str | None


@dataclass(frozen=True)
class LinkedGameRow:
    game_id: int
    name: str
    year_published: int | None
    thumbnail_url: str | None


def map_game_ids_by_bgg_id(database_session: Session, bgg_ids: Collection[int]) -> dict[int, int]:
    rows = database_session.execute(select(Game.bgg_id, Game.id).where(Game.bgg_id.in_(bgg_ids)))
    return {bgg_id: game_id for bgg_id, game_id in rows if bgg_id is not None}


def reserve_bgg_id(database_session: Session, bgg_id: int) -> None:
    """Until the transaction ends, nobody else can add the same game of BGG."""
    database_session.execute(select(func.pg_advisory_xact_lock(bgg_id)))


def add_pending_link(
    database_session: Session, game_id: int, status: BggLinkStatus = BggLinkStatus.PENDING
) -> None:
    database_session.execute(
        insert(BggPendingLink)
        .values(game_id=game_id, status=status)
        .on_conflict_do_update(index_elements=[BggPendingLink.game_id], set_={"status": status})
    )


def find_pending_link(database_session: Session, game_id: int) -> BggPendingLink | None:
    return database_session.get(BggPendingLink, game_id)


def delete_pending_link(database_session: Session, game_id: int) -> None:
    database_session.execute(delete(BggPendingLink).where(BggPendingLink.game_id == game_id))


def delete_link_candidates(database_session: Session, game_id: int) -> None:
    database_session.execute(delete(BggLinkCandidate).where(BggLinkCandidate.game_id == game_id))


def delete_unused_candidates(database_session: Session) -> None:
    database_session.execute(
        delete(BggCandidate).where(~exists().where(BggLinkCandidate.bgg_id == BggCandidate.bgg_id))
    )


def list_due_game_rows(
    database_session: Session,
    *,
    retry_dates: Sequence[datetime],
    limit: int,
) -> list[PendingGameRow]:
    """`retry_dates[n]` is the moment before which the attempt number n + 1 must have happened.

    Whoever waited longest goes first, and with more attempts than dates it is not tried again.
    """
    is_due = or_(
        BggPendingLink.attempt_count == 0,
        *(
            and_(
                BggPendingLink.attempt_count == attempt_count,
                BggPendingLink.last_attempt_at <= retry_date,
            )
            for attempt_count, retry_date in enumerate(retry_dates, start=1)
        ),
    )
    statement = (
        select(Game, GameName.name, BggPendingLink)
        .join(BggPendingLink, BggPendingLink.game_id == Game.id)
        .join(GameName, and_(GameName.game_id == Game.id, GameName.kind == GameNameKind.PRIMARY))
        .where(BggPendingLink.status == BggLinkStatus.PENDING, is_due)
        .order_by(BggPendingLink.last_attempt_at.nulls_first(), Game.id)
        .limit(limit)
    )
    return [PendingGameRow(*row) for row in database_session.execute(statement)]


def save_candidates(
    database_session: Session, game_id: int, candidates: Sequence[BggCandidate]
) -> None:
    for candidate in candidates:
        database_session.merge(candidate)
    database_session.flush()
    database_session.add_all(
        [BggLinkCandidate(game_id=game_id, bgg_id=candidate.bgg_id) for candidate in candidates]
    )
    database_session.flush()


def list_candidate_rows(database_session: Session, creator_id: int) -> list[CandidateRow]:
    """Of every game that is waiting for an answer from the person who added it."""
    statement = (
        select(
            BggPendingLink.game_id,
            BggCandidate.bgg_id,
            BggCandidate.name,
            BggCandidate.year_published,
            BggCandidate.thumbnail_url,
        )
        .join(Game, Game.id == BggPendingLink.game_id)
        .join(BggLinkCandidate, BggLinkCandidate.game_id == BggPendingLink.game_id)
        .join(BggCandidate, BggCandidate.bgg_id == BggLinkCandidate.bgg_id)
        .where(
            Game.created_by_user_id == creator_id,
            BggPendingLink.status == BggLinkStatus.NEEDS_CONFIRMATION,
        )
        .order_by(BggPendingLink.game_id, BggCandidate.year_published.nulls_last())
    )
    return [CandidateRow(*row) for row in database_session.execute(statement)]


def list_unaccepted_link_rows(database_session: Session, creator_id: int) -> list[LinkedGameRow]:
    statement = (
        select(Game.id, GameName.name, Game.year_published, Game.thumbnail_url)
        .join(HandWrittenDetails, HandWrittenDetails.game_id == Game.id)
        .join(GameName, and_(GameName.game_id == Game.id, GameName.kind == GameNameKind.PRIMARY))
        .where(
            Game.created_by_user_id == creator_id, HandWrittenDetails.is_link_accepted.is_(False)
        )
        .order_by(Game.id)
    )
    return [LinkedGameRow(*row) for row in database_session.execute(statement)]


def find_hand_written_details(database_session: Session, game_id: int) -> HandWrittenDetails | None:
    return database_session.get(HandWrittenDetails, game_id)


def list_names(database_session: Session, game_id: int) -> Sequence[GameName]:
    return database_session.scalars(
        select(GameName).where(GameName.game_id == game_id).order_by(GameName.id)
    ).all()


def delete_bgg_names(database_session: Session, game_id: int) -> None:
    database_session.execute(
        delete(GameName).where(GameName.game_id == game_id, GameName.source == GameNameSource.BGG)
    )


def replace_mechanics(
    database_session: Session, game_id: int, mechanics: Sequence[BggMechanic]
) -> None:
    database_session.execute(delete(GameMechanic).where(GameMechanic.game_id == game_id))
    if not mechanics:
        return
    new_mechanics = insert(Mechanic).values(
        [{"bgg_id": mechanic.bgg_id, "name": mechanic.name} for mechanic in mechanics]
    )
    mechanic_ids = database_session.scalars(
        new_mechanics.on_conflict_do_update(
            index_elements=[Mechanic.bgg_id], set_={"name": new_mechanics.excluded.name}
        ).returning(Mechanic.id)
    ).all()
    database_session.add_all(
        [GameMechanic(game_id=game_id, mechanic_id=mechanic_id) for mechanic_id in mechanic_ids]
    )
    database_session.flush()


def list_mechanic_names(database_session: Session, game_id: int) -> Sequence[str]:
    return database_session.scalars(
        select(Mechanic.name)
        .join(GameMechanic, GameMechanic.mechanic_id == Mechanic.id)
        .where(GameMechanic.game_id == game_id)
        .order_by(Mechanic.name)
    ).all()


def lock_pending_link(database_session: Session, game_id: int) -> BggPendingLink | None:
    """Two runs at once take turns, and the second one sees what the first one did."""
    return database_session.scalar(
        select(BggPendingLink)
        .where(BggPendingLink.game_id == game_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
