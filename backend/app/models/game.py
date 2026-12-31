from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.enums import GameNameKind, GameNameSource, MatchMode
from app.db.base import Base
from app.db.column_types import build_enum_column_type

MAXIMUM_GAME_NAME_LENGTH = 255
MAXIMUM_IMAGE_URL_LENGTH = 500
# Created by a migration. Ignores capital letters, accents, punctuation and spaces.
NORMALIZE_NAME_FUNCTION = "normalize_game_name"


class Game(Base):
    __tablename__ = "games"
    __table_args__ = (
        CheckConstraint("minimum_players >= 1", name="minimum_players_positive"),
        CheckConstraint("minimum_players <= maximum_players", name="players_in_order"),
        CheckConstraint("minimum_playing_minutes >= 1", name="minimum_playing_minutes_positive"),
        CheckConstraint(
            "minimum_playing_minutes <= maximum_playing_minutes", name="playing_minutes_in_order"
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    year_published: Mapped[int | None] = mapped_column(SmallInteger)
    minimum_players: Mapped[int | None] = mapped_column(SmallInteger)
    maximum_players: Mapped[int | None] = mapped_column(SmallInteger)
    minimum_playing_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    maximum_playing_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    default_match_mode: Mapped[MatchMode] = mapped_column(
        build_enum_column_type(MatchMode, "default_match_mode")
    )
    # Everything until the next blank line comes from BGG.
    bgg_id: Mapped[int | None] = mapped_column(Integer, unique=True)
    description: Mapped[str | None] = mapped_column(Text)
    minimum_age: Mapped[int | None] = mapped_column(SmallInteger)
    complexity_weight: Mapped[Decimal | None] = mapped_column(Numeric(3, 2))
    bgg_average_rating: Mapped[Decimal | None] = mapped_column(Numeric(4, 2))
    cover_image_url: Mapped[str | None] = mapped_column(String(MAXIMUM_IMAGE_URL_LENGTH))
    thumbnail_url: Mapped[str | None] = mapped_column(String(MAXIMUM_IMAGE_URL_LENGTH))
    bgg_synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    created_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    names: Mapped[list["GameName"]] = relationship(
        back_populates="game", cascade="all, delete-orphan", passive_deletes=True
    )


class GameName(Base):
    __tablename__ = "game_names"
    __table_args__ = (
        CheckConstraint("btrim(name) <> ''", name="name_not_blank"),
        Index(
            "uq_game_names_one_primary_per_game",
            "game_id",
            unique=True,
            postgresql_where=text("kind = 'primary'"),
        ),
        Index("ix_game_names_game_id", "game_id"),
        Index("ix_game_names_normalized", text(f"{NORMALIZE_NAME_FUNCTION}(name)")),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    game_id: Mapped[int] = mapped_column(ForeignKey("games.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(MAXIMUM_GAME_NAME_LENGTH))
    kind: Mapped[GameNameKind] = mapped_column(build_enum_column_type(GameNameKind, "kind"))
    source: Mapped[GameNameSource] = mapped_column(
        build_enum_column_type(GameNameSource, "source"), server_default=GameNameSource.USER.value
    )

    game: Mapped[Game] = relationship(back_populates="names")


class GameExpansion(Base):
    __tablename__ = "game_expansions"
    __table_args__ = (
        CheckConstraint("base_game_id <> expansion_game_id", name="not_its_own_expansion"),
    )

    base_game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), primary_key=True
    )
    expansion_game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), primary_key=True, index=True
    )


class Mechanic(Base):
    """How a game is played, such as "Dice Rolling". They all come from BGG."""

    __tablename__ = "mechanics"

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    bgg_id: Mapped[int] = mapped_column(Integer, unique=True)
    name: Mapped[str] = mapped_column(String(100))


class GameMechanic(Base):
    __tablename__ = "game_mechanics"

    game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), primary_key=True
    )
    mechanic_id: Mapped[int] = mapped_column(
        ForeignKey("mechanics.id", ondelete="CASCADE"), primary_key=True, index=True
    )
