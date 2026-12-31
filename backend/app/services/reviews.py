from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.core.errors import ForbiddenError, NotFoundError
from app.crud.game_lists import is_game_in_list
from app.crud.games import find_game
from app.crud.groups import list_member_ids
from app.crud.reviews import (
    delete_review,
    find_review,
    get_rating_summary,
    list_ranked_game_rows,
    list_review_rows,
    save_review,
)
from app.models.user import User
from app.schemas.game import GameReference
from app.schemas.review import GameReviews, OwnReview, RankedGame, ReviewForm, ReviewSummary
from app.services.groups import get_group_row

REVIEWS_PER_PAGE = 20
MAXIMUM_RANKED_GAMES = 100
# Among everyone, a game needs about this many reviews before its own average weighs the most.
TRUSTED_REVIEW_COUNT = 5
PLAIN_AVERAGE = 0


def check_game_exists(database_session: Session, game_id: int) -> None:
    if find_game(database_session, game_id) is None:
        raise NotFoundError("No encontramos este juego.")


def list_game_reviews(
    database_session: Session, user: User, game_id: int, page_number: int
) -> GameReviews:
    check_game_exists(database_session, game_id)
    own_review = find_review(database_session, user.id, game_id)
    average_rating, review_count = get_rating_summary(database_session, game_id)
    rows = list_review_rows(
        database_session,
        game_id,
        excluded_user_id=user.id,
        limit=REVIEWS_PER_PAGE + 1,
        offset=(page_number - 1) * REVIEWS_PER_PAGE,
    )
    return GameReviews(
        average_rating=average_rating,
        review_count=review_count,
        own_review=(
            OwnReview(rating=own_review.rating, comment=own_review.comment) if own_review else None
        ),
        can_review=own_review is not None
        or is_game_in_list(database_session, GameList.COLLECTION, user.id, game_id),
        reviews=[
            ReviewSummary(
                username=row.username,
                rating=row.rating,
                comment=row.comment,
                updated_at=row.updated_at,
            )
            for row in rows[:REVIEWS_PER_PAGE]
        ],
        has_more=len(rows) > REVIEWS_PER_PAGE,
    )


def review_game(database_session: Session, user: User, game_id: int, form: ReviewForm) -> None:
    """The review stays when the game leaves the collection, and can still be changed."""
    check_game_exists(database_session, game_id)
    if (
        not is_game_in_list(database_session, GameList.COLLECTION, user.id, game_id)
        and find_review(database_session, user.id, game_id) is None
    ):
        raise ForbiddenError("Solo puedes reseñar juegos que tienes.")
    save_review(database_session, user.id, game_id, form.rating, form.comment)
    database_session.commit()


def remove_review(database_session: Session, user: User, game_id: int) -> None:
    delete_review(database_session, user.id, game_id)
    database_session.commit()


def build_ranking(
    database_session: Session, user_ids: list[int] | None, trusted_review_count: int
) -> list[RankedGame]:
    return [
        RankedGame(
            position=row.position,
            game=GameReference(id=row.game_id, name=row.name, thumbnail_url=row.thumbnail_url),
            average_rating=row.average_rating,
            review_count=row.review_count,
        )
        for row in list_ranked_game_rows(
            database_session,
            user_ids=user_ids,
            trusted_review_count=trusted_review_count,
            limit=MAXIMUM_RANKED_GAMES,
        )
    ]


def get_personal_ranking(database_session: Session, user: User) -> list[RankedGame]:
    return build_ranking(database_session, [user.id], PLAIN_AVERAGE)


def get_group_ranking(database_session: Session, user: User, group_id: int) -> list[RankedGame]:
    get_group_row(database_session, user, group_id)
    member_ids = list(list_member_ids(database_session, group_id))
    return build_ranking(database_session, member_ids, PLAIN_AVERAGE)


def get_global_ranking(database_session: Session) -> list[RankedGame]:
    """A single 10 is not enough to be the first."""
    return build_ranking(database_session, None, TRUSTED_REVIEW_COUNT)
