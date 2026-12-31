from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import Player, User


def find_user_by_email(database_session: Session, email: str) -> User | None:
    return database_session.scalar(select(User).where(func.lower(User.email) == email.lower()))


def find_user_by_username(database_session: Session, username: str) -> User | None:
    return database_session.scalar(
        select(User).where(func.lower(User.username) == username.lower())
    )


def add_user(database_session: Session, username: str, email: str, password_hash: str) -> User:
    user = User(username=username, email=email, password_hash=password_hash, player=Player())
    database_session.add(user)
    database_session.flush()
    return user


def find_user_by_id(database_session: Session, user_id: int) -> User | None:
    return database_session.get(User, user_id)
