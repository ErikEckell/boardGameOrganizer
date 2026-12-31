from collections.abc import Collection
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.enums import GameNameKind
from app.models.game import Game, GameName
from app.models.review import Review
from app.models.user import User


@dataclass(frozen=True)
class ReviewRow:
    username: str
    rating: int
    comment: str | None
    updated_at: datetime


@dataclass(frozen=True)
class RankedGameRow:
    position: int
    game_id: int
    name: str
    thumbnail_url: str | None
    average_rating: float
    review_count: int


def find_review(database_session: Session, user_id: int, game_id: int) -> Review | None:
    return database_session.get(Review, (user_id, game_id))


def save_review(
    database_session: Session, user_id: int, game_id: int, rating: int, comment: str | None
) -> None:
    """Reviewing a game again changes the review, also when it happens twice at once."""
    values = {"rating": rating, "comment": comment}
    database_session.execute(
        insert(Review)
        .values(user_id=user_id, game_id=game_id, **values)
        .on_conflict_do_update(
            index_elements=[Review.user_id, Review.game_id],
            set_={**values, "updated_at": func.now()},
        )
    )


def delete_review(database_session: Session, user_id: int, game_id: int) -> None:
    database_session.execute(
        delete(Review).where(Review.user_id == user_id, Review.game_id == game_id)
    )


def list_review_rows(
    database_session: Session, game_id: int, *, excluded_user_id: int, limit: int, offset: int
) -> list[ReviewRow]:
    """Most recent first."""
    return [
        ReviewRow(*row)
        for row in database_session.execute(
            select(User.username, Review.rating, Review.comment, Review.updated_at)
            .join(User, User.id == Review.user_id)
            .where(Review.game_id == game_id, Review.user_id != excluded_user_id)
            .order_by(Review.updated_at.desc(), Review.user_id)
            .limit(limit)
            .offset(offset)
        )
    ]


def get_rating_summary(database_session: Session, game_id: int) -> tuple[float | None, int]:
    average_rating, review_count = database_session.execute(
        select(func.avg(Review.rating), func.count()).where(Review.game_id == game_id)
    ).one()
    return (None if average_rating is None else float(average_rating)), review_count


def list_ranked_game_rows(
    database_session: Session,
    *,
    user_ids: Collection[int] | None,
    trusted_review_count: int,
    limit: int,
) -> list[RankedGameRow]:
    """The best rated games, from everyone or only from some people.

    Each game counts as if it also had `trusted_review_count` reviews with the average of all
    games. With zero, it is the plain average.
    """
    considered = select(Review.game_id, Review.rating)
    if user_ids is not None:
        considered = considered.where(Review.user_id.in_(user_ids))
    considered_reviews = considered.subquery()
    average_of_all = select(func.avg(considered_reviews.c.rating)).scalar_subquery()
    review_count = func.count()
    weighted_rating = (
        func.sum(considered_reviews.c.rating) + average_of_all * trusted_review_count
    ) / (review_count + trusted_review_count)
    position = func.rank().over(order_by=(weighted_rating.desc(), review_count.desc()))
    statement = (
        select(
            position,
            considered_reviews.c.game_id,
            GameName.name,
            Game.thumbnail_url,
            func.avg(considered_reviews.c.rating),
            review_count,
        )
        .join(
            GameName,
            (GameName.game_id == considered_reviews.c.game_id)
            & (GameName.kind == GameNameKind.PRIMARY),
        )
        .join(Game, Game.id == considered_reviews.c.game_id)
        .group_by(considered_reviews.c.game_id, GameName.name, Game.thumbnail_url)
        .order_by(position, func.lower(GameName.name))
        .limit(limit)
    )
    return [
        RankedGameRow(row[0], row[1], row[2], row[3], float(row[4]), row[5])
        for row in database_session.execute(statement)
    ]


def count_reviews_by_user(database_session: Session, user_id: int) -> int:
    return (
        database_session.scalar(
            select(func.count()).select_from(Review).where(Review.user_id == user_id)
        )
        or 0
    )
