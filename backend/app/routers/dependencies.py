from typing import Annotated

from fastapi import Cookie, Depends, Request
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.enums import EmailDelivery
from app.db.session import get_database_session
from app.integrations.bgg.client import BggClient, build_bgg_client
from app.integrations.email.senders import EmailSender, build_email_sender
from app.models.user import User
from app.services.authentication import find_logged_in_user, get_logged_in_user

SESSION_COOKIE_NAME = "session"
CLIENT_ADDRESS_HEADER = "x-real-ip"
UNKNOWN_CLIENT_ADDRESS = "unknown"

AppSettings = Annotated[Settings, Depends(get_settings)]
DatabaseSession = Annotated[Session, Depends(get_database_session)]
SessionToken = Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)]


def get_client_address(request: Request) -> str:
    """Vercel writes this header itself, so a client cannot fake it in production."""
    forwarded_address = request.headers.get(CLIENT_ADDRESS_HEADER)
    if forwarded_address:
        return forwarded_address
    return request.client.host if request.client else UNKNOWN_CLIENT_ADDRESS


def get_current_user(database_session: DatabaseSession, session_token: SessionToken = None) -> User:
    return get_logged_in_user(database_session, session_token)


def find_current_user(
    database_session: DatabaseSession, session_token: SessionToken = None
) -> User | None:
    return find_logged_in_user(database_session, session_token)


def get_email_sender(settings: AppSettings) -> EmailSender:
    return build_email_sender(settings)


def get_optional_email_sender(settings: AppSettings) -> EmailSender | None:
    """For emails that are nice to have, which are skipped when emails are disabled."""
    if settings.email_delivery is EmailDelivery.DISABLED:
        return None
    return build_email_sender(settings)


def get_bgg_client(settings: AppSettings) -> BggClient | None:
    return build_bgg_client(settings)


ClientAddress = Annotated[str, Depends(get_client_address)]
LoggedInUser = Annotated[User, Depends(get_current_user)]
OptionalUser = Annotated[User | None, Depends(find_current_user)]
EmailSenderInUse = Annotated[EmailSender, Depends(get_email_sender)]
OptionalEmailSender = Annotated[EmailSender | None, Depends(get_optional_email_sender)]
OptionalBggClient = Annotated[BggClient | None, Depends(get_bgg_client)]
