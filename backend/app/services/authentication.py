import logging
from datetime import timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import EmailActionPurpose, RateLimitedAction
from app.core.errors import AppError, InvalidFieldError, NotLoggedInError
from app.core.security import create_token, hash_password, hash_token, is_password_correct
from app.crud.authentication import (
    add_email_action_token,
    add_login_session,
    delete_expired_login_sessions,
    delete_login_session,
    delete_login_sessions_of_user,
    delete_unused_email_action_tokens,
    find_user_by_session,
    use_email_action_token,
)
from app.crud.users import add_user, find_user_by_email, find_user_by_username
from app.integrations.email.messages import build_password_reset_email, build_welcome_email
from app.integrations.email.senders import EmailDeliveryError, EmailSender
from app.models.user import UNIQUE_EMAIL_INDEX, UNIQUE_USERNAME_INDEX, User
from app.schemas.authentication import LoginForm, PasswordResetForm, ProfileForm, RegistrationForm
from app.services.rate_limits import ensure_attempt_is_allowed, record_attempt

logger = logging.getLogger(__name__)

LOGIN_SESSION_DURATION = timedelta(days=30)
PASSWORD_RESET_DURATION = timedelta(hours=1)
EXPIRED_LINK_MESSAGE = "Este enlace ya no sirve. Pide uno nuevo."
USERNAME_TAKEN_MESSAGE = "Ese nombre de usuario ya está en uso."
EMAIL_TAKEN_MESSAGE = "Ya hay una cuenta con ese correo."
WRONG_CREDENTIALS_MESSAGE = "El correo o la contraseña no son correctos."


def translate_duplicate_user_error(error: IntegrityError) -> Exception:
    """The database has the last word when two people pick the same name at the same time."""
    error_text = str(error.orig)
    if UNIQUE_USERNAME_INDEX in error_text:
        return InvalidFieldError("username", USERNAME_TAKEN_MESSAGE)
    if UNIQUE_EMAIL_INDEX in error_text:
        return InvalidFieldError("email", EMAIL_TAKEN_MESSAGE)
    return error


def register_user(
    database_session: Session, registration: RegistrationForm, client_address: str
) -> User:
    ensure_attempt_is_allowed(database_session, RateLimitedAction.REGISTRATION, client_address)
    record_attempt(database_session, RateLimitedAction.REGISTRATION, client_address)
    try:
        user = add_user(
            database_session,
            username=registration.username,
            email=registration.email,
            password_hash=hash_password(registration.password),
        )
        database_session.commit()
    except IntegrityError as error:
        database_session.rollback()
        raise translate_duplicate_user_error(error) from error
    return user


def send_welcome_email(user: User, email_sender: EmailSender | None, app_base_url: str) -> None:
    """The account already exists, so a problem with the email must not look like a failure."""
    if email_sender is None:
        return
    try:
        email_sender.send(build_welcome_email(user.email, user.username, app_base_url))
    except EmailDeliveryError:
        logger.exception("The welcome email could not be sent")


def authenticate_user(
    database_session: Session, credentials: LoginForm, client_address: str
) -> User:
    """Limits attempts per address and per account, so changing either one does not help."""
    attempt_origins = (f"address:{client_address}", f"account:{credentials.email}")
    for origin in attempt_origins:
        ensure_attempt_is_allowed(database_session, RateLimitedAction.LOGIN, origin)

    user = find_user_by_email(database_session, credentials.email)
    password_hash = user.password_hash if user else None
    if not is_password_correct(credentials.password, password_hash) or user is None:
        for origin in attempt_origins:
            record_attempt(database_session, RateLimitedAction.LOGIN, origin)
        raise NotLoggedInError(WRONG_CREDENTIALS_MESSAGE)
    return user


def start_login_session(database_session: Session, user: User) -> str:
    current_time = get_current_time()
    session_token = create_token()
    delete_expired_login_sessions(database_session, user.id, current_time)
    add_login_session(
        database_session, user, hash_token(session_token), current_time + LOGIN_SESSION_DURATION
    )
    database_session.commit()
    return session_token


def end_login_session(database_session: Session, session_token: str | None) -> None:
    if session_token:
        delete_login_session(database_session, hash_token(session_token))
        database_session.commit()


def get_logged_in_user(database_session: Session, session_token: str | None) -> User:
    user = (
        find_user_by_session(database_session, hash_token(session_token), get_current_time())
        if session_token
        else None
    )
    if user is None:
        raise NotLoggedInError
    return user


def is_username_available(database_session: Session, username: str) -> bool:
    return find_user_by_username(database_session, username) is None


def update_profile(database_session: Session, user: User, profile: ProfileForm) -> User:
    user.username = profile.username
    try:
        database_session.commit()
    except IntegrityError as error:
        database_session.rollback()
        raise translate_duplicate_user_error(error) from error
    return user


def request_password_reset(
    database_session: Session,
    email: str,
    client_address: str,
    email_sender: EmailSender,
    app_base_url: str,
) -> None:
    """Behaves the same when the account does not exist, so nobody can find out who has one."""
    attempt_origins = (f"address:{client_address}", f"account:{email}")
    for origin in attempt_origins:
        ensure_attempt_is_allowed(
            database_session, RateLimitedAction.PASSWORD_RESET_REQUEST, origin
        )
    for origin in attempt_origins:
        record_attempt(database_session, RateLimitedAction.PASSWORD_RESET_REQUEST, origin)

    user = find_user_by_email(database_session, email)
    if user is None:
        return
    reset_token = create_token()
    delete_unused_email_action_tokens(database_session, EmailActionPurpose.PASSWORD_RESET, user.id)
    add_email_action_token(
        database_session,
        EmailActionPurpose.PASSWORD_RESET,
        user,
        hash_token(reset_token),
        get_current_time() + PASSWORD_RESET_DURATION,
    )
    database_session.commit()
    try:
        email_sender.send(
            build_password_reset_email(user.email, user.username, app_base_url, reset_token)
        )
    except EmailDeliveryError:
        logger.exception("The password reset email could not be sent")


def reset_password(database_session: Session, password_reset: PasswordResetForm) -> User:
    """Closes every session, in case someone else was using the account."""
    used_token = use_email_action_token(
        database_session,
        EmailActionPurpose.PASSWORD_RESET,
        hash_token(password_reset.token),
        get_current_time(),
    )
    if used_token is None:
        raise AppError(EXPIRED_LINK_MESSAGE)
    user = used_token.user
    user.password_hash = hash_password(password_reset.password)
    delete_login_sessions_of_user(database_session, user.id)
    database_session.commit()
    return user
