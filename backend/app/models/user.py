from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    String,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

MAXIMUM_USERNAME_LENGTH = 20
MAXIMUM_EMAIL_LENGTH = 254
MAXIMUM_GUEST_NAME_LENGTH = 50
UNIQUE_USERNAME_INDEX = "uq_users_username_lowercase"
UNIQUE_EMAIL_INDEX = "uq_users_email_lowercase"


class Player(Base):
    """Anyone who takes part in a match, with or without an account."""

    __tablename__ = "players"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Guest(Base):
    """A player without an account. Only the person who added it can manage it."""

    __tablename__ = "guests"
    __table_args__ = (
        CheckConstraint("btrim(name) <> ''", name="name_not_blank"),
        Index("uq_guests_name_per_creator", "created_by_user_id", text("lower(name)"), unique=True),
    )

    player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id", ondelete="CASCADE"), primary_key=True
    )
    created_by_user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(MAXIMUM_GUEST_NAME_LENGTH))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    player: Mapped[Player] = relationship()


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), unique=True)
    username: Mapped[str] = mapped_column(String(MAXIMUM_USERNAME_LENGTH))
    email: Mapped[str] = mapped_column(String(MAXIMUM_EMAIL_LENGTH))
    password_hash: Mapped[str] = mapped_column(String)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    player: Mapped[Player] = relationship()

    __table_args__ = (
        Index(UNIQUE_USERNAME_INDEX, func.lower(username), unique=True),
        Index(UNIQUE_EMAIL_INDEX, func.lower(email), unique=True),
    )
