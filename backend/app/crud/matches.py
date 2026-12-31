from collections.abc import Collection, Sequence

from sqlalchemy import ColumnElement, delete, exists, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.game import GameExpansion
from app.models.group import Group, GroupMember
from app.models.match import Match, MatchParticipant, MatchSide
from app.models.user import User


def _is_visible_to(user: User) -> ColumnElement[bool]:
    """Whoever saved it, whoever played it and, for a group match, everyone in the group."""
    return or_(
        Match.created_by_user_id == user.id,
        exists().where(
            MatchParticipant.match_id == Match.id, MatchParticipant.player_id == user.player_id
        ),
        exists().where(GroupMember.group_id == Match.group_id, GroupMember.user_id == user.id),
    )


def list_matches(
    database_session: Session,
    user: User,
    *,
    match_id: int | None = None,
    group_id: int | None = None,
    game_id: int | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> Sequence[Match]:
    """Most recent first, only with what the person is allowed to see."""
    statement = (
        select(Match)
        .options(
            selectinload(Match.sides).selectinload(MatchSide.participants),
            selectinload(Match.expansions),
        )
        .where(_is_visible_to(user))
        .order_by(Match.played_on.desc(), Match.id.desc())
    )
    if match_id is not None:
        statement = statement.where(Match.id == match_id)
    if group_id is not None:
        statement = statement.where(Match.group_id == group_id)
    if game_id is not None:
        statement = statement.where(Match.game_id == game_id)
    return database_session.scalars(statement.limit(limit).offset(offset)).all()


def save_match(database_session: Session, match: Match) -> None:
    database_session.add(match)
    database_session.flush()


def delete_match(database_session: Session, match_id: int) -> None:
    database_session.execute(delete(Match).where(Match.id == match_id))


def list_group_names(database_session: Session, group_ids: Collection[int]) -> dict[int, str]:
    rows = database_session.execute(select(Group.id, Group.name).where(Group.id.in_(group_ids)))
    return {group_id: name for group_id, name in rows}


def are_expansions_of(
    database_session: Session, base_game_id: int, expansion_game_ids: Collection[int]
) -> bool:
    known_expansions = database_session.scalars(
        select(GameExpansion.expansion_game_id).where(
            GameExpansion.base_game_id == base_game_id,
            GameExpansion.expansion_game_id.in_(expansion_game_ids),
        )
    )
    return set(known_expansions) == set(expansion_game_ids)
