from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import delete, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, aliased

from app.core.enums import GroupRole
from app.models.group import Group, GroupInviteLink, GroupMember
from app.models.user import User


@dataclass(frozen=True)
class GroupRow:
    """A group as one of its members sees it."""

    group: Group
    role: GroupRole
    member_count: int


@dataclass(frozen=True)
class GroupMemberRow:
    user_id: int
    username: str
    role: GroupRole


def list_group_rows(
    database_session: Session, user_id: int, group_id: int | None = None
) -> list[GroupRow]:
    """Only returns groups the person belongs to, also when asking for a specific one."""
    all_members = aliased(GroupMember)
    member_count = (
        select(func.count())
        .select_from(all_members)
        .where(all_members.group_id == Group.id)
        .scalar_subquery()
    )
    statement = (
        select(Group, GroupMember.role, member_count)
        .join(GroupMember, GroupMember.group_id == Group.id)
        .where(GroupMember.user_id == user_id)
        .order_by(func.lower(Group.name), Group.id)
    )
    if group_id is not None:
        statement = statement.where(Group.id == group_id)
    return [GroupRow(*row) for row in database_session.execute(statement)]


def list_member_rows(database_session: Session, group_id: int) -> list[GroupMemberRow]:
    """Who joined first comes first."""
    return [
        GroupMemberRow(*row)
        for row in database_session.execute(
            select(User.id, User.username, GroupMember.role)
            .join(GroupMember, GroupMember.user_id == User.id)
            .where(GroupMember.group_id == group_id)
            .order_by(GroupMember.joined_at, User.id)
        )
    ]


def list_member_ids(database_session: Session, group_id: int) -> Sequence[int]:
    return database_session.scalars(
        select(GroupMember.user_id).where(GroupMember.group_id == group_id)
    ).all()


def list_ids_of_people_in_shared_groups(database_session: Session, user_id: int) -> set[int]:
    """Always includes the person, even without groups."""
    own_group_ids = select(GroupMember.group_id).where(GroupMember.user_id == user_id)
    people_ids = database_session.scalars(
        select(GroupMember.user_id).where(GroupMember.group_id.in_(own_group_ids))
    )
    return {user_id, *people_ids}


def add_group(database_session: Session, name: str, owner_id: int) -> Group:
    group = Group(name=name)
    database_session.add(group)
    database_session.flush()
    database_session.add(GroupMember(group_id=group.id, user_id=owner_id, role=GroupRole.OWNER))
    database_session.flush()
    return group


def lock_group(database_session: Session, group_id: int) -> Group | None:
    """Changes to the members of a group take turns, so it never ends without an owner."""
    return database_session.scalar(select(Group).where(Group.id == group_id).with_for_update())


def delete_group(database_session: Session, group_id: int) -> None:
    database_session.execute(delete(Group).where(Group.id == group_id))


def add_group_member(database_session: Session, group_id: int, user_id: int) -> None:
    """Joining again changes nothing, and never takes the group away from its owner."""
    database_session.execute(
        insert(GroupMember)
        .values(group_id=group_id, user_id=user_id, role=GroupRole.MEMBER)
        .on_conflict_do_nothing()
    )


def delete_group_member(database_session: Session, group_id: int, user_id: int) -> None:
    database_session.execute(
        delete(GroupMember).where(GroupMember.group_id == group_id, GroupMember.user_id == user_id)
    )


def make_group_owner(database_session: Session, group_id: int, user_id: int) -> None:
    database_session.execute(
        update(GroupMember)
        .where(GroupMember.group_id == group_id, GroupMember.user_id == user_id)
        .values(role=GroupRole.OWNER)
    )


def find_active_invite_link(
    database_session: Session, group_id: int, current_time: datetime
) -> GroupInviteLink | None:
    return database_session.scalar(
        select(GroupInviteLink)
        .where(
            GroupInviteLink.group_id == group_id,
            GroupInviteLink.revoked_at.is_(None),
            GroupInviteLink.expires_at > current_time,
        )
        .order_by(GroupInviteLink.expires_at.desc())
        .limit(1)
    )


def add_invite_link(
    database_session: Session, group_id: int, user_id: int, code: str, expires_at: datetime
) -> GroupInviteLink:
    invite_link = GroupInviteLink(
        group_id=group_id, created_by_user_id=user_id, code=code, expires_at=expires_at
    )
    database_session.add(invite_link)
    database_session.flush()
    return invite_link


def revoke_invite_links(database_session: Session, group_id: int, current_time: datetime) -> None:
    database_session.execute(
        update(GroupInviteLink)
        .where(GroupInviteLink.group_id == group_id, GroupInviteLink.revoked_at.is_(None))
        .values(revoked_at=current_time)
    )


def find_group_by_invite_code(
    database_session: Session, code: str, current_time: datetime
) -> Group | None:
    return database_session.scalar(
        select(Group)
        .join(GroupInviteLink, GroupInviteLink.group_id == Group.id)
        .where(
            GroupInviteLink.code == code,
            GroupInviteLink.revoked_at.is_(None),
            GroupInviteLink.expires_at > current_time,
        )
    )
