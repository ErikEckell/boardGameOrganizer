from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, SmallInteger, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

MINIMUM_REVIEW_RATING = 1
MAXIMUM_REVIEW_RATING = 10
MAXIMUM_COMMENT_LENGTH = 2000


class Review(Base):
    """What one person thinks of a game. The key makes it impossible to review it twice."""

    __tablename__ = "reviews"
    __table_args__ = (
        CheckConstraint(
            f"rating BETWEEN {MINIMUM_REVIEW_RATING} AND {MAXIMUM_REVIEW_RATING}",
            name="rating_in_range",
        ),
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    rating: Mapped[int] = mapped_column(SmallInteger)
    comment: Mapped[str | None] = mapped_column(String(MAXIMUM_COMMENT_LENGTH))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
