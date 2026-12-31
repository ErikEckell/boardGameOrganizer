from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, SmallInteger, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.enums import BggLinkStatus
from app.db.base import Base
from app.db.column_types import build_enum_column_type
from app.models.game import MAXIMUM_GAME_NAME_LENGTH, MAXIMUM_IMAGE_URL_LENGTH


class BggPendingLink(Base):
    """A game added by hand that has no data from BGG. The row disappears when it gets them."""

    __tablename__ = "bgg_pending_links"

    game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), primary_key=True
    )
    status: Mapped[BggLinkStatus] = mapped_column(
        build_enum_column_type(BggLinkStatus, "status"),
        server_default=BggLinkStatus.PENDING.value,
    )
    attempt_count: Mapped[int] = mapped_column(SmallInteger, server_default="0")
    last_attempt_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class BggCandidate(Base):
    """A game of BGG proposed for one or more games. Its data is only written once."""

    __tablename__ = "bgg_candidates"

    bgg_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    name: Mapped[str] = mapped_column(String(MAXIMUM_GAME_NAME_LENGTH))
    year_published: Mapped[int | None] = mapped_column(SmallInteger)
    thumbnail_url: Mapped[str | None] = mapped_column(String(MAXIMUM_IMAGE_URL_LENGTH))


class BggLinkCandidate(Base):
    __tablename__ = "bgg_link_candidates"

    game_id: Mapped[int] = mapped_column(
        ForeignKey("bgg_pending_links.game_id", ondelete="CASCADE"), primary_key=True
    )
    bgg_id: Mapped[int] = mapped_column(
        ForeignKey("bgg_candidates.bgg_id", ondelete="CASCADE"), primary_key=True, index=True
    )


class HandWrittenDetails(Base):
    """What a person wrote before BGG replaced it, to be able to undo the link."""

    __tablename__ = "hand_written_details"

    game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), primary_key=True
    )
    name_id: Mapped[int] = mapped_column(
        ForeignKey("game_names.id", ondelete="CASCADE"), unique=True
    )
    year_published: Mapped[int | None] = mapped_column(SmallInteger)
    minimum_players: Mapped[int | None] = mapped_column(SmallInteger)
    maximum_players: Mapped[int | None] = mapped_column(SmallInteger)
    minimum_playing_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    maximum_playing_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    is_link_accepted: Mapped[bool]
    """False until the person who added the game knows that it was linked."""
