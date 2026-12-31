from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session

from app.core.enums import GameNameKind, MatchMode
from app.crud.players import get_name_of_player
from app.models.game import Game, GameName
from app.models.game_lists import CollectionItem
from app.models.match import Match, MatchExpansion, MatchParticipant, MatchSide
from app.models.user import Guest, Player, User


@dataclass(frozen=True)
class PlayedMatchRow:
    """One match from the point of view of one of its players."""

    match_id: int
    game_id: int
    game_name: str
    thumbnail_url: str | None
    played_on: date
    mode: MatchMode
    duration_minutes: int | None
    is_winner: bool
    score: Decimal | None


@dataclass(frozen=True)
class GroupResultRow:
    """One player in one match of a group."""

    match_id: int
    game_id: int
    game_name: str
    duration_minutes: int | None
    mode: MatchMode
    player_id: int
    player_name: str
    is_winner: bool


@dataclass(frozen=True)
class CompanionRow:
    name: str
    match_count: int


@dataclass(frozen=True)
class UnplayedGameRow:
    game_id: int
    name: str
    thumbnail_url: str | None


def _is_primary_name_of(game_id: ColumnElement[int]) -> ColumnElement[bool]:
    return (GameName.game_id == game_id) & (GameName.kind == GameNameKind.PRIMARY)


def list_played_match_rows(
    database_session: Session, player_id: int, group_id: int | None, game_id: int | None
) -> list[PlayedMatchRow]:
    """From the oldest to the most recent."""
    statement = (
        select(
            Match.id,
            Match.game_id,
            GameName.name,
            Game.thumbnail_url,
            Match.played_on,
            Match.mode,
            Match.duration_minutes,
            MatchSide.is_winner,
            MatchSide.score,
        )
        .join(MatchSide, MatchSide.match_id == Match.id)
        .join(MatchParticipant, MatchParticipant.side_id == MatchSide.id)
        .join(Game, Game.id == Match.game_id)
        .join(GameName, _is_primary_name_of(Match.game_id.expression))
        .where(MatchParticipant.player_id == player_id)
        .order_by(Match.played_on, Match.id)
    )
    if group_id is not None:
        statement = statement.where(Match.group_id == group_id)
    if game_id is not None:
        statement = statement.where(Match.game_id == game_id)
    return [PlayedMatchRow(*row) for row in database_session.execute(statement)]


def list_companion_rows(
    database_session: Session, player_id: int, match_ids: list[int], limit: int
) -> list[CompanionRow]:
    """Who shared most of those matches, on any side."""
    match_count = func.count()
    companion_name = get_name_of_player()
    statement = (
        select(companion_name, match_count)
        .select_from(MatchParticipant)
        .join(Player, Player.id == MatchParticipant.player_id)
        .outerjoin(User, User.player_id == Player.id)
        .outerjoin(Guest, Guest.player_id == Player.id)
        .where(MatchParticipant.match_id.in_(match_ids), MatchParticipant.player_id != player_id)
        .group_by(Player.id, companion_name)
        .order_by(match_count.desc(), func.lower(companion_name))
        .limit(limit)
    )
    return [CompanionRow(*row) for row in database_session.execute(statement)]


def list_unplayed_game_rows(
    database_session: Session, user_id: int, player_id: int
) -> list[UnplayedGameRow]:
    """Games of the collection the person never played, alone or as an expansion."""
    own_match_ids = select(MatchParticipant.match_id).where(MatchParticipant.player_id == player_id)
    played_game_ids = select(Match.game_id).where(Match.id.in_(own_match_ids))
    played_expansion_ids = select(MatchExpansion.expansion_game_id).where(
        MatchExpansion.match_id.in_(own_match_ids)
    )
    statement = (
        select(CollectionItem.game_id, GameName.name, Game.thumbnail_url)
        .join(Game, Game.id == CollectionItem.game_id)
        .join(GameName, _is_primary_name_of(CollectionItem.game_id.expression))
        .where(
            CollectionItem.user_id == user_id,
            CollectionItem.game_id.not_in(played_game_ids),
            CollectionItem.game_id.not_in(played_expansion_ids),
        )
        .order_by(func.lower(GameName.name))
    )
    return [UnplayedGameRow(*row) for row in database_session.execute(statement)]


def count_collection_games(database_session: Session, user_id: int) -> int:
    return (
        database_session.scalar(
            select(func.count())
            .select_from(CollectionItem)
            .where(CollectionItem.user_id == user_id)
        )
        or 0
    )


def list_group_result_rows(database_session: Session, group_id: int) -> list[GroupResultRow]:
    statement = (
        select(
            Match.id,
            Match.game_id,
            GameName.name,
            Match.duration_minutes,
            Match.mode,
            Player.id,
            get_name_of_player(),
            MatchSide.is_winner,
        )
        .join(MatchSide, MatchSide.match_id == Match.id)
        .join(MatchParticipant, MatchParticipant.side_id == MatchSide.id)
        .join(Player, Player.id == MatchParticipant.player_id)
        .outerjoin(User, User.player_id == Player.id)
        .outerjoin(Guest, Guest.player_id == Player.id)
        .join(GameName, _is_primary_name_of(Match.game_id.expression))
        .where(Match.group_id == group_id)
        .order_by(Match.id)
    )
    return [GroupResultRow(*row) for row in database_session.execute(statement)]
