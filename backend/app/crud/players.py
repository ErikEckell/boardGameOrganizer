from collections.abc import Collection
from dataclasses import dataclass

from sqlalchemy import ColumnElement, delete, func, or_, select, update
from sqlalchemy.orm import Session, aliased

from app.models.group import GroupMember
from app.models.match import Match, MatchParticipant
from app.models.user import Guest, Player, User


@dataclass(frozen=True)
class PlayerRow:
    player_id: int
    name: str
    is_guest: bool
    guest_creator_id: int | None


def get_name_of_player() -> ColumnElement[str]:
    return func.coalesce(User.username, Guest.name)


def list_player_rows(
    database_session: Session, player_ids: Collection[int]
) -> dict[int, PlayerRow]:
    statement = (
        select(Player.id, get_name_of_player(), User.id.is_(None), Guest.created_by_user_id)
        .outerjoin(User, User.player_id == Player.id)
        .outerjoin(Guest, Guest.player_id == Player.id)
        .where(Player.id.in_(player_ids))
    )
    return {row[0]: PlayerRow(*row) for row in database_session.execute(statement)}


def list_available_player_rows(
    database_session: Session, user: User, group_id: int | None
) -> list[PlayerRow]:
    """People the user can add to a match, starting with those who played most recently.

    In a group match: its members, the user's own guests and guests who already played there.
    Otherwise: people from any shared group, and anyone in the matches the user saved.
    """
    own_membership = aliased(GroupMember)
    shared_group_ids = select(own_membership.group_id).where(own_membership.user_id == user.id)
    known_matches = select(MatchParticipant.player_id).join(
        Match, Match.id == MatchParticipant.match_id
    )
    if group_id is None:
        member_condition: ColumnElement[bool] = GroupMember.group_id.in_(shared_group_ids)
        played_before = known_matches.where(Match.created_by_user_id == user.id)
        known_players: ColumnElement[bool] = Player.id.in_(played_before)
    else:
        member_condition = GroupMember.group_id == group_id
        played_before = known_matches.where(Match.group_id == group_id)
        known_players = Guest.player_id.in_(played_before)
    member_ids = select(GroupMember.user_id).where(member_condition)
    last_played_on = (
        select(func.max(Match.played_on))
        .join(MatchParticipant, MatchParticipant.match_id == Match.id)
        .where(MatchParticipant.player_id == Player.id, Match.created_by_user_id == user.id)
        .scalar_subquery()
    )
    statement = (
        select(Player.id, get_name_of_player(), User.id.is_(None), Guest.created_by_user_id)
        .outerjoin(User, User.player_id == Player.id)
        .outerjoin(Guest, Guest.player_id == Player.id)
        .where(
            or_(
                User.id == user.id,
                Guest.created_by_user_id == user.id,
                User.id.in_(member_ids),
                known_players,
            )
        )
        .order_by(
            (Player.id == user.player_id).desc(),
            last_played_on.desc().nulls_last(),
            func.lower(get_name_of_player()),
        )
    )
    return [PlayerRow(*row) for row in database_session.execute(statement)]


def find_guest(database_session: Session, player_id: int) -> Guest | None:
    return database_session.get(Guest, player_id)


def find_guest_by_name(database_session: Session, creator_id: int, name: str) -> Guest | None:
    return database_session.scalar(
        select(Guest).where(
            Guest.created_by_user_id == creator_id, func.lower(Guest.name) == func.lower(name)
        )
    )


def add_guest(database_session: Session, creator_id: int, name: str) -> Guest:
    guest = Guest(created_by_user_id=creator_id, name=name, player=Player())
    database_session.add(guest)
    database_session.flush()
    return guest


def have_played_together(
    database_session: Session, first_player_id: int, second_player_id: int
) -> bool:
    other_participant = aliased(MatchParticipant)
    return (
        database_session.scalar(
            select(MatchParticipant.match_id)
            .join(other_participant, other_participant.match_id == MatchParticipant.match_id)
            .where(
                MatchParticipant.player_id == first_player_id,
                other_participant.player_id == second_player_id,
            )
            .limit(1)
        )
        is not None
    )


def count_matches_of_player(database_session: Session, player_id: int) -> int:
    return (
        database_session.scalar(
            select(func.count())
            .select_from(MatchParticipant)
            .where(MatchParticipant.player_id == player_id)
        )
        or 0
    )


def replace_guest_with_player(
    database_session: Session, guest_player_id: int, player_id: int
) -> None:
    """The matches of the guest become matches of the player, and the guest disappears."""
    database_session.execute(
        update(MatchParticipant)
        .where(MatchParticipant.player_id == guest_player_id)
        .values(player_id=player_id)
    )
    database_session.execute(delete(Player).where(Player.id == guest_player_id))
