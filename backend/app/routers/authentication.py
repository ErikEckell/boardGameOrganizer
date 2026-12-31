from fastapi import APIRouter, Response, status

from app.models.user import User
from app.routers.dependencies import (
    SESSION_COOKIE_NAME,
    AppSettings,
    ClientAddress,
    DatabaseSession,
    EmailSenderInUse,
    LoggedInUser,
    OptionalEmailSender,
    SessionToken,
)
from app.schemas.authentication import (
    CurrentUser,
    EmailForm,
    LoginForm,
    PasswordResetForm,
    ProfileForm,
    RegistrationForm,
    Username,
    UsernameAvailability,
)
from app.services.authentication import (
    LOGIN_SESSION_DURATION,
    authenticate_user,
    end_login_session,
    is_username_available,
    register_user,
    request_password_reset,
    reset_password,
    send_welcome_email,
    start_login_session,
    update_profile,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def build_current_user(user: User) -> CurrentUser:
    return CurrentUser(id=user.id, username=user.username, email=user.email)


def set_session_cookie(response: Response, session_token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE_NAME,
        session_token,
        max_age=int(LOGIN_SESSION_DURATION.total_seconds()),
        httponly=True,
        secure=True,
        samesite="lax",
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    registration: RegistrationForm,
    response: Response,
    database_session: DatabaseSession,
    client_address: ClientAddress,
    email_sender: OptionalEmailSender,
    settings: AppSettings,
) -> CurrentUser:
    user = register_user(database_session, registration, client_address)
    set_session_cookie(response, start_login_session(database_session, user))
    send_welcome_email(user, email_sender, settings.app_base_url)
    return build_current_user(user)


@router.post("/login")
def log_in(
    credentials: LoginForm,
    response: Response,
    database_session: DatabaseSession,
    client_address: ClientAddress,
) -> CurrentUser:
    user = authenticate_user(database_session, credentials, client_address)
    set_session_cookie(response, start_login_session(database_session, user))
    return build_current_user(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def log_out(
    response: Response, database_session: DatabaseSession, session_token: SessionToken = None
) -> None:
    end_login_session(database_session, session_token)
    response.delete_cookie(SESSION_COOKIE_NAME, httponly=True, secure=True, samesite="lax")


@router.get("/me")
def read_current_user(user: LoggedInUser) -> CurrentUser:
    return build_current_user(user)


@router.patch("/me")
def edit_profile(
    profile: ProfileForm, user: LoggedInUser, database_session: DatabaseSession
) -> CurrentUser:
    return build_current_user(update_profile(database_session, user, profile))


@router.get("/username-availability")
def check_username(username: Username, database_session: DatabaseSession) -> UsernameAvailability:
    return UsernameAvailability(is_available=is_username_available(database_session, username))


@router.post("/password-reset-requests", status_code=status.HTTP_202_ACCEPTED)
def ask_for_password_reset(
    form: EmailForm,
    database_session: DatabaseSession,
    client_address: ClientAddress,
    email_sender: EmailSenderInUse,
    settings: AppSettings,
) -> None:
    request_password_reset(
        database_session, form.email, client_address, email_sender, settings.app_base_url
    )


@router.post("/password-resets")
def choose_new_password(
    password_reset: PasswordResetForm, response: Response, database_session: DatabaseSession
) -> CurrentUser:
    user = reset_password(database_session, password_reset)
    set_session_cookie(response, start_login_session(database_session, user))
    return build_current_user(user)
