from datetime import timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import EmailActionPurpose, EmailTemplate, RateLimitedAction
from app.core.errors import AppError, ConflictError, ExternalServiceError, NotFoundError
from app.core.security import create_token, hash_token
from app.crud.authentication import (
    add_email_action_token,
    find_valid_email_action_token,
    use_email_action_token,
)
from app.crud.players import (
    add_guest,
    count_matches_of_player,
    find_guest,
    find_guest_by_name,
    have_played_together,
    replace_guest_with_player,
)
from app.crud.users import find_user_by_id
from app.integrations.email.senders import EMAIL_UNAVAILABLE_MESSAGE, EmailSender
from app.models.user import Guest, User
from app.schemas.match import AvailablePlayer, GuestForm, GuestInvitationPreview
from app.services.emails import send_email
from app.services.rate_limits import ensure_attempt_is_allowed, record_attempt

GUEST_INVITATION_DURATION = timedelta(days=30)
GUEST_INVITATION_PATH = "/guest-invitation"
INVALID_INVITATION_MESSAGE = "Esta invitación ya no sirve. Pide que te envíen otra."


def save_guest(database_session: Session, user: User, form: GuestForm) -> AvailablePlayer:
    """The same name is the same person, so their matches stay together."""
    guest = find_guest_by_name(database_session, user.id, form.name)
    if guest is None:
        try:
            guest = add_guest(database_session, user.id, form.name)
            database_session.commit()
        except IntegrityError:
            # Another request added the same name first.
            database_session.rollback()
            guest = find_guest_by_name(database_session, user.id, form.name)
            if guest is None:
                raise
    return AvailablePlayer(
        player_id=guest.player_id, name=guest.name, is_guest=True, is_current_user=False
    )


def invite_guest(
    database_session: Session,
    user: User,
    player_id: int,
    recipient: str,
    email_sender: EmailSender,
    app_base_url: str,
) -> None:
    guest = find_guest(database_session, player_id)
    if guest is None or guest.created_by_user_id != user.id:
        raise NotFoundError("No encontramos a esta persona entre tus invitados.")
    origin = f"user:{user.id}"
    ensure_attempt_is_allowed(database_session, RateLimitedAction.EMAIL_INVITATION, origin)
    record_attempt(database_session, RateLimitedAction.EMAIL_INVITATION, origin)
    token = create_token()
    add_email_action_token(
        database_session,
        EmailActionPurpose.GUEST_INVITATION,
        guest,
        hash_token(token),
        get_current_time() + GUEST_INVITATION_DURATION,
    )
    database_session.commit()
    was_sent = send_email(
        email_sender,
        EmailTemplate.GUEST_INVITATION,
        recipient,
        inviter=user.username,
        guest_name=guest.name,
        invite_link=f"{app_base_url}{GUEST_INVITATION_PATH}#{token}",
    )
    if not was_sent:
        raise ExternalServiceError(EMAIL_UNAVAILABLE_MESSAGE)


def preview_guest_invitation(database_session: Session, token: str) -> GuestInvitationPreview:
    saved_token = find_valid_email_action_token(
        database_session,
        EmailActionPurpose.GUEST_INVITATION,
        hash_token(token),
        get_current_time(),
    )
    if saved_token is None or saved_token.guest is None:
        raise AppError(INVALID_INVITATION_MESSAGE)
    guest: Guest = saved_token.guest
    inviter = find_user_by_id(database_session, guest.created_by_user_id)
    assert inviter is not None
    return GuestInvitationPreview(
        guest_name=guest.name,
        inviter=inviter.username,
        match_count=count_matches_of_player(database_session, guest.player_id),
    )


def accept_guest_invitation(database_session: Session, user: User, token: str) -> None:
    """Opening the link is what proves who the guest is. Having the same email is not enough."""
    used_token = use_email_action_token(
        database_session,
        EmailActionPurpose.GUEST_INVITATION,
        hash_token(token),
        get_current_time(),
    )
    if used_token is None or used_token.guest_player_id is None:
        raise AppError(INVALID_INVITATION_MESSAGE)
    guest_player_id = used_token.guest_player_id
    if have_played_together(database_session, guest_player_id, user.player_id):
        raise ConflictError("Ya apareces en una de esas partidas, así que no eres esta persona.")
    replace_guest_with_player(database_session, guest_player_id, user.player_id)
    database_session.commit()
