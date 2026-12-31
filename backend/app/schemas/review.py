from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field

from app.models.review import (
    MAXIMUM_COMMENT_LENGTH,
    MAXIMUM_REVIEW_RATING,
    MINIMUM_REVIEW_RATING,
)
from app.schemas.game import GameReference
from app.schemas.match import turn_blank_into_none


class ReviewForm(BaseModel):
    rating: Annotated[int, Field(ge=MINIMUM_REVIEW_RATING, le=MAXIMUM_REVIEW_RATING)]
    comment: Annotated[
        str | None, Field(max_length=MAXIMUM_COMMENT_LENGTH), AfterValidator(turn_blank_into_none)
    ] = None


class OwnReview(BaseModel):
    rating: int
    comment: str | None


class ReviewSummary(OwnReview):
    username: str
    updated_at: datetime


class GameReviews(BaseModel):
    average_rating: float | None
    review_count: int
    own_review: OwnReview | None
    can_review: bool
    """Only who has the game, or reviewed it when they had it."""
    reviews: list[ReviewSummary]
    """Of other people."""
    has_more: bool


class RankedGame(BaseModel):
    position: int
    """Games with the same rating share it."""
    game: GameReference
    average_rating: float
    review_count: int
