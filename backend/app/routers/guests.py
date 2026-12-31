from fastapi import APIRouter, status

from app.routers.dependencies import (
    AppSettings,
    DatabaseSession,
    EmailSenderInUse,
    LoggedInUser,
)
from app.routers.groups import RowId
from app.schemas.authentication import EmailForm
from app.schemas.match import (
    AvailablePlayer,
    GuestForm,
    GuestInvitationPreview,
    GuestInvitationToken,
)
from app.services.guests import (
    accept_guest_invitation,
    invite_guest,
    preview_guest_invitation,
    save_guest,
)

router = APIRouter(prefix="/guests", tags=["guests"])
# The token travels in the body, never in an address that servers write in their logs.
invitations_router = APIRouter(prefix="/guest-invitations", tags=["guests"])


@router.post("")
def add_guest(
    form: GuestForm, database_session: DatabaseSession, user: LoggedInUser
) -> AvailablePlayer:
    return save_guest(database_session, user, form)


@router.post("/{player_id}/email-invitations", status_code=status.HTTP_204_NO_CONTENT)
def send_invitation(
    player_id: RowId,
    form: EmailForm,
    database_session: DatabaseSession,
    user: LoggedInUser,
    email_sender: EmailSenderInUse,
    settings: AppSettings,
) -> None:
    invite_guest(database_session, user, player_id, form.email, email_sender, settings.app_base_url)


@invitations_router.post("/preview")
def read_invitation(
    form: GuestInvitationToken, database_session: DatabaseSession
) -> GuestInvitationPreview:
    return preview_guest_invitation(database_session, form.token)


@invitations_router.post("/accept", status_code=status.HTTP_204_NO_CONTENT)
def accept_invitation(
    form: GuestInvitationToken, database_session: DatabaseSession, user: LoggedInUser
) -> None:
    accept_guest_invitation(database_session, user, form.token)
