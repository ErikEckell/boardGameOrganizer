from datetime import timedelta

from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import (
    EmailTemplate,
    GameDifficulty,
    GameList,
    GroupRole,
    MatchMode,
    RateLimitedAction,
)
from app.core.errors import ExternalServiceError, ForbiddenError, NotFoundError
from app.core.security import create_token
from app.crud.game_lists import list_usernames_by_game
from app.crud.games import GameRow, list_game_rows, list_playable_game_rows
from app.crud.groups import (
    GroupRow,
    add_group,
    add_group_member,
    add_invite_link,
    delete_group,
    delete_group_member,
    find_active_invite_link,
    find_group_by_invite_code,
    list_group_rows,
    list_member_ids,
    list_member_rows,
    lock_group,
    make_group_owner,
    revoke_invite_links,
)
from app.integrations.email.senders import EMAIL_UNAVAILABLE_MESSAGE, EmailSender
from app.models.group import Group
from app.models.user import User
from app.schemas.group import (
    GroupDetails,
    GroupForm,
    GroupGame,
    GroupGamePage,
    GroupInvite,
    GroupInvitePreview,
    GroupMemberSummary,
    GroupSummary,
)
from app.services.emails import send_email
from app.services.games import GAMES_PER_PAGE, build_game_summary
from app.services.rate_limits import ensure_attempt_is_allowed, record_attempt

INVITE_LINK_DURATION = timedelta(days=7)
JOIN_GROUP_PATH = "/join"
GROUP_NOT_FOUND_MESSAGE = "No encontramos este grupo."
INVALID_INVITE_MESSAGE = "Esta invitación ya no sirve. Pide un enlace nuevo."


def build_group_summary(row: GroupRow) -> GroupSummary:
    return GroupSummary(
        id=row.group.id, name=row.group.name, role=row.role, member_count=row.member_count
    )


def list_groups(database_session: Session, user: User) -> list[GroupSummary]:
    return [build_group_summary(row) for row in list_group_rows(database_session, user.id)]


def get_group_row(database_session: Session, user: User, group_id: int) -> GroupRow:
    """Someone else's group looks as if it did not exist."""
    rows = list_group_rows(database_session, user.id, group_id)
    if not rows:
        raise NotFoundError(GROUP_NOT_FOUND_MESSAGE)
    return rows[0]


def get_owned_group(database_session: Session, user: User, group_id: int) -> Group:
    row = get_group_row(database_session, user, group_id)
    if row.role is not GroupRole.OWNER:
        raise ForbiddenError("Solo quien administra el grupo puede hacer esto.")
    return row.group


def get_group_details(database_session: Session, user: User, group_id: int) -> GroupDetails:
    summary = build_group_summary(get_group_row(database_session, user, group_id))
    return GroupDetails(
        **summary.model_dump(),
        members=[
            GroupMemberSummary(user_id=member.user_id, username=member.username, role=member.role)
            for member in list_member_rows(database_session, group_id)
        ],
    )


def create_group(database_session: Session, user: User, form: GroupForm) -> GroupDetails:
    group = add_group(database_session, form.name, user.id)
    database_session.commit()
    return get_group_details(database_session, user, group.id)


def rename_group(
    database_session: Session, user: User, group_id: int, form: GroupForm
) -> GroupDetails:
    get_owned_group(database_session, user, group_id).name = form.name
    database_session.commit()
    return get_group_details(database_session, user, group_id)


def remove_group(database_session: Session, user: User, group_id: int) -> None:
    get_owned_group(database_session, user, group_id)
    delete_group(database_session, group_id)
    database_session.commit()


def remove_group_member(
    database_session: Session, user: User, group_id: int, member_id: int
) -> None:
    """The owner can remove anyone, and each person can leave. An empty group disappears."""
    lock_group(database_session, group_id)
    row = get_group_row(database_session, user, group_id)
    if member_id != user.id and row.role is not GroupRole.OWNER:
        raise ForbiddenError("Solo quien administra el grupo puede quitar a otras personas.")
    delete_group_member(database_session, group_id, member_id)
    remaining_members = list_member_rows(database_session, group_id)
    if not remaining_members:
        delete_group(database_session, group_id)
    elif all(member.role is not GroupRole.OWNER for member in remaining_members):
        make_group_owner(database_session, group_id, remaining_members[0].user_id)
    database_session.commit()


def get_invite_link(database_session: Session, user: User, group_id: int) -> GroupInvite:
    """Everyone shares the same link until it expires, so it is easy to cancel."""
    get_group_row(database_session, user, group_id)
    lock_group(database_session, group_id)
    current_time = get_current_time()
    invite_link = find_active_invite_link(database_session, group_id, current_time)
    if invite_link is None:
        invite_link = add_invite_link(
            database_session,
            group_id,
            user.id,
            create_token(),
            current_time + INVITE_LINK_DURATION,
        )
    invite = GroupInvite(code=invite_link.code, expires_at=invite_link.expires_at)
    database_session.commit()
    return invite


def cancel_invite_link(database_session: Session, user: User, group_id: int) -> None:
    get_owned_group(database_session, user, group_id)
    revoke_invite_links(database_session, group_id, get_current_time())
    database_session.commit()


def send_group_invitation(
    database_session: Session,
    user: User,
    group_id: int,
    recipient: str,
    email_sender: EmailSender,
    app_base_url: str,
) -> None:
    group_name = get_group_row(database_session, user, group_id).group.name
    origin = f"user:{user.id}"
    ensure_attempt_is_allowed(database_session, RateLimitedAction.EMAIL_INVITATION, origin)
    record_attempt(database_session, RateLimitedAction.EMAIL_INVITATION, origin)
    invite = get_invite_link(database_session, user, group_id)
    was_sent = send_email(
        email_sender,
        EmailTemplate.GROUP_INVITATION,
        recipient,
        inviter=user.username,
        group_name=group_name,
        invite_link=f"{app_base_url}{JOIN_GROUP_PATH}/{invite.code}",
    )
    if not was_sent:
        raise ExternalServiceError(EMAIL_UNAVAILABLE_MESSAGE)


def get_invited_group(database_session: Session, code: str) -> Group:
    group = find_group_by_invite_code(database_session, code, get_current_time())
    if group is None:
        raise NotFoundError(INVALID_INVITE_MESSAGE)
    return group


def preview_invite(database_session: Session, user: User | None, code: str) -> GroupInvitePreview:
    group = get_invited_group(database_session, code)
    member_ids = list_member_ids(database_session, group.id)
    is_member = user is not None and user.id in member_ids
    return GroupInvitePreview(
        group_name=group.name,
        member_count=len(member_ids),
        group_id=group.id if is_member else None,
    )


def join_group(database_session: Session, user: User, code: str) -> GroupDetails:
    group_id = get_invited_group(database_session, code).id
    add_group_member(database_session, group_id, user.id)
    database_session.commit()
    return get_group_details(database_session, user, group_id)


def build_group_games(
    database_session: Session, rows: list[GameRow], member_ids: list[int]
) -> list[GroupGame]:
    game_ids = [row.game.id for row in rows]
    owners = list_usernames_by_game(database_session, GameList.COLLECTION, member_ids, game_ids)
    wishers = list_usernames_by_game(database_session, GameList.WISHLIST, member_ids, game_ids)
    return [
        GroupGame(
            **build_game_summary(row).model_dump(),
            owners=owners.get(row.game.id, []),
            wishers=wishers.get(row.game.id, []),
        )
        for row in rows
    ]


def list_group_games(
    database_session: Session,
    user: User,
    group_id: int,
    game_list: GameList,
    search: str | None,
    page_number: int,
) -> GroupGamePage:
    """The games of all members together. Each one appears once, with the people who have it."""
    get_group_row(database_session, user, group_id)
    member_ids = list(list_member_ids(database_session, group_id))
    rows = list_game_rows(
        database_session,
        user_id=user.id,
        search=search.strip() if search else None,
        game_list=game_list,
        list_owner_ids=member_ids,
        limit=GAMES_PER_PAGE + 1,
        offset=(page_number - 1) * GAMES_PER_PAGE,
    )
    return GroupGamePage(
        games=build_group_games(database_session, rows[:GAMES_PER_PAGE], member_ids),
        has_more=len(rows) > GAMES_PER_PAGE,
    )


def suggest_games(
    database_session: Session,
    user: User,
    *,
    group_id: int | None,
    player_count: int | None,
    available_minutes: int | None,
    match_mode: MatchMode | None,
    difficulty: GameDifficulty | None,
) -> list[GroupGame]:
    """Games to play now, from the person's collection or from everyone's in a group."""
    owner_ids = [user.id]
    if group_id is not None:
        get_group_row(database_session, user, group_id)
        owner_ids = list(list_member_ids(database_session, group_id))
    rows = list_playable_game_rows(
        database_session,
        user_id=user.id,
        owner_ids=owner_ids,
        player_count=player_count,
        available_minutes=available_minutes,
        match_mode=match_mode,
        difficulty=difficulty,
    )
    return build_group_games(database_session, rows, owner_ids)
