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
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.enums import EmailActionPurpose, RateLimitedAction
from app.db.base import Base
from app.db.column_types import build_enum_column_type
from app.models.user import Guest, User

SHA256_HEX_LENGTH = 64


class LoginSession(Base):
    __tablename__ = "login_sessions"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(SHA256_HEX_LENGTH), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    user: Mapped[User] = relationship()


class EmailActionToken(Base):
    """A single-use link sent by email. Only its hash is stored."""

    __tablename__ = "email_action_tokens"
    __table_args__ = (
        CheckConstraint(
            "(purpose = 'password_reset' AND user_id IS NOT NULL AND guest_player_id IS NULL)"
            " OR (purpose = 'guest_invitation'"
            " AND guest_player_id IS NOT NULL AND user_id IS NULL)",
            name="target_matches_purpose",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    purpose: Mapped[EmailActionPurpose] = mapped_column(
        build_enum_column_type(EmailActionPurpose, "purpose")
    )
    token_hash: Mapped[str] = mapped_column(String(SHA256_HEX_LENGTH), unique=True)
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    guest_player_id: Mapped[int | None] = mapped_column(
        ForeignKey("guests.player_id", ondelete="CASCADE"), index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    user: Mapped[User | None] = relationship()
    guest: Mapped[Guest | None] = relationship()


class RateLimitEvent(Base):
    __tablename__ = "rate_limit_events"
    __table_args__ = (Index("ix_rate_limit_events_lookup", "action", "origin_hash", "created_at"),)

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    action: Mapped[RateLimitedAction] = mapped_column(
        build_enum_column_type(RateLimitedAction, "action")
    )
    origin_hash: Mapped[str] = mapped_column(String(SHA256_HEX_LENGTH))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
