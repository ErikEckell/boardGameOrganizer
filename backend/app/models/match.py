from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Identity,
    Index,
    Numeric,
    SmallInteger,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.enums import MatchMode
from app.db.base import Base
from app.db.column_types import build_enum_column_type

MAXIMUM_NOTES_LENGTH = 2000
MAXIMUM_SIDE_NAME_LENGTH = 40
SCORE_DIGITS = 9
SCORE_DECIMALS = 2


class Match(Base):
    """One time a game was played. Without a group, it belongs to the person who saved it."""

    __tablename__ = "matches"
    __table_args__ = (
        CheckConstraint("duration_minutes >= 1", name="duration_minutes_positive"),
        Index("ix_matches_played_on", "played_on", "id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    game_id: Mapped[int] = mapped_column(ForeignKey("games.id"), index=True)
    group_id: Mapped[int | None] = mapped_column(
        ForeignKey("groups.id", ondelete="SET NULL"), index=True
    )
    created_by_user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    played_on: Mapped[date]
    duration_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    notes: Mapped[str | None] = mapped_column(String(MAXIMUM_NOTES_LENGTH))
    mode: Mapped[MatchMode] = mapped_column(build_enum_column_type(MatchMode, "mode"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    sides: Mapped[list["MatchSide"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True, order_by="MatchSide.id"
    )
    expansions: Mapped[list["MatchExpansion"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )


class MatchSide(Base):
    """Who wins together: one player, a team, or everyone in a cooperative game."""

    __tablename__ = "match_sides"
    __table_args__ = (UniqueConstraint("id", "match_id"),)

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    match_id: Mapped[int] = mapped_column(ForeignKey("matches.id", ondelete="CASCADE"), index=True)
    name: Mapped[str | None] = mapped_column(String(MAXIMUM_SIDE_NAME_LENGTH))
    score: Mapped[Decimal | None] = mapped_column(Numeric(SCORE_DIGITS, SCORE_DECIMALS))
    is_winner: Mapped[bool]

    participants: Mapped[list["MatchParticipant"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )


class MatchParticipant(Base):
    """The keys make it impossible to play twice in a match, or on a side of another one."""

    __tablename__ = "match_participants"
    __table_args__ = (
        ForeignKeyConstraint(
            ["side_id", "match_id"], ["match_sides.id", "match_sides.match_id"], ondelete="CASCADE"
        ),
    )

    match_id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), primary_key=True, index=True)
    side_id: Mapped[int] = mapped_column(BigInteger, index=True)


class MatchExpansion(Base):
    __tablename__ = "match_expansions"

    match_id: Mapped[int] = mapped_column(
        ForeignKey("matches.id", ondelete="CASCADE"), primary_key=True
    )
    expansion_game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id"), primary_key=True, index=True
    )
