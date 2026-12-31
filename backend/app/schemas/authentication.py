import re
from typing import Annotated

from pydantic import AfterValidator, BaseModel, EmailStr, Field, field_validator

from app.models.user import MAXIMUM_EMAIL_LENGTH, MAXIMUM_USERNAME_LENGTH

MINIMUM_USERNAME_LENGTH = 3
MINIMUM_PASSWORD_LENGTH = 8
MAXIMUM_PASSWORD_LENGTH = 128
MAXIMUM_TOKEN_LENGTH = 100
USERNAME_PATTERN = re.compile(r"[A-Za-z0-9._]+")


def validate_username(username: str) -> str:
    trimmed_username = username.strip()
    if not MINIMUM_USERNAME_LENGTH <= len(trimmed_username) <= MAXIMUM_USERNAME_LENGTH:
        raise ValueError(
            f"Usa entre {MINIMUM_USERNAME_LENGTH} y {MAXIMUM_USERNAME_LENGTH} caracteres."
        )
    if not USERNAME_PATTERN.fullmatch(trimmed_username):
        raise ValueError("Usa solo letras sin tilde, números, puntos y guiones bajos.")
    return trimmed_username


def validate_new_password(password: str) -> str:
    if not MINIMUM_PASSWORD_LENGTH <= len(password) <= MAXIMUM_PASSWORD_LENGTH:
        raise ValueError(
            f"Usa entre {MINIMUM_PASSWORD_LENGTH} y {MAXIMUM_PASSWORD_LENGTH} caracteres."
        )
    return password


Username = Annotated[str, AfterValidator(validate_username)]
NewPassword = Annotated[str, AfterValidator(validate_new_password)]


class EmailForm(BaseModel):
    email: Annotated[EmailStr, Field(max_length=MAXIMUM_EMAIL_LENGTH)]

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, email: object) -> object:
        return email.strip().lower() if isinstance(email, str) else email


class RegistrationForm(EmailForm):
    username: Username
    password: NewPassword


class LoginForm(EmailForm):
    password: Annotated[str, Field(max_length=MAXIMUM_PASSWORD_LENGTH)]


class ProfileForm(BaseModel):
    username: Username


class PasswordResetForm(BaseModel):
    token: Annotated[str, Field(max_length=MAXIMUM_TOKEN_LENGTH)]
    password: NewPassword


class CurrentUser(BaseModel):
    """The only response with an email. It is only sent to its owner."""

    id: int
    username: str
    email: str


class UsernameAvailability(BaseModel):
    is_available: bool
