from datetime import timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import RateLimitedAction
from app.core.errors import InvalidFieldError, NotLoggedInError
from app.core.security import create_token, hash_password, hash_token, is_password_correct
from app.crud.authentication import (
    add_login_session,
    delete_expired_login_sessions,
    delete_login_session,
    find_user_by_session,
)
from app.crud.users import add_user, find_user_by_email, find_user_by_username
from app.models.user import UNIQUE_EMAIL_INDEX, UNIQUE_USERNAME_INDEX, User
from app.schemas.authentication import LoginForm, ProfileForm, RegistrationForm
from app.services.rate_limits import ensure_attempt_is_allowed, record_attempt

LOGIN_SESSION_DURATION = timedelta(days=30)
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
