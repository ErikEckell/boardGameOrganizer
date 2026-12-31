from typing import Annotated

from fastapi import APIRouter, Query, status

from app.routers.dependencies import DatabaseSession, LoggedInUser
from app.routers.games import MAXIMUM_PAGE_NUMBER, GameId
from app.routers.groups import RowId
from app.schemas.review import GameReviews, RankedGame, ReviewForm
from app.services import reviews as review_service

router = APIRouter(prefix="/games/{game_id}", tags=["reviews"])
rankings_router = APIRouter(prefix="/rankings", tags=["reviews"])


@router.get("/reviews")
def read_reviews(
    game_id: GameId,
    database_session: DatabaseSession,
    user: LoggedInUser,
    page_number: Annotated[int, Query(alias="page", ge=1, le=MAXIMUM_PAGE_NUMBER)] = 1,
) -> GameReviews:
    return review_service.list_game_reviews(database_session, user, game_id, page_number)


@router.put("/review", status_code=status.HTTP_204_NO_CONTENT)
def put_review(
    game_id: GameId, form: ReviewForm, database_session: DatabaseSession, user: LoggedInUser
) -> None:
    review_service.review_game(database_session, user, game_id, form)


@router.delete("/review", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(game_id: GameId, database_session: DatabaseSession, user: LoggedInUser) -> None:
    review_service.remove_review(database_session, user, game_id)


@rankings_router.get("/personal")
def read_personal_ranking(
    database_session: DatabaseSession, user: LoggedInUser
) -> list[RankedGame]:
    return review_service.get_personal_ranking(database_session, user)


@rankings_router.get("/global")
def read_global_ranking(database_session: DatabaseSession, _user: LoggedInUser) -> list[RankedGame]:
    return review_service.get_global_ranking(database_session)


@rankings_router.get("/groups/{group_id}")
def read_group_ranking(
    group_id: RowId, database_session: DatabaseSession, user: LoggedInUser
) -> list[RankedGame]:
    return review_service.get_group_ranking(database_session, user, group_id)
