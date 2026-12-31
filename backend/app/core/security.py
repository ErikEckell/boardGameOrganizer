import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

TOKEN_LENGTH_BYTES = 32

_password_hasher = PasswordHasher()
# Checked when the account does not exist, so both cases take the same time.
_UNKNOWN_USER_PASSWORD_HASH = _password_hasher.hash(secrets.token_urlsafe(TOKEN_LENGTH_BYTES))


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def is_password_correct(password: str, password_hash: str | None) -> bool:
    try:
        _password_hasher.verify(password_hash or _UNKNOWN_USER_PASSWORD_HASH, password)
    except (VerificationError, InvalidHashError):
        return False
    return password_hash is not None


def create_token() -> str:
    return secrets.token_urlsafe(TOKEN_LENGTH_BYTES)


def hash_token(token: str) -> str:
    """Tokens are long and random, so a fast hash is enough to keep a stolen database useless."""
    return hashlib.sha256(token.encode()).hexdigest()
