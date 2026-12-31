from typing import Annotated

from fastapi import APIRouter, Query

from app.routers.dependencies import DatabaseSession, LoggedInUser
from app.routers.groups import RowId
from app.routers.matches import OptionalRowId
from app.schemas.match import EARLIEST_MATCH_DATE
from app.schemas.statistics import AchievementProgress, GroupStatistics, PersonalStatistics
from app.services import statistics as statistics_service

MAXIMUM_YEAR = 9999

router = APIRouter(tags=["statistics"])


@router.get("/statistics")
def read_personal_statistics(
    database_session: DatabaseSession,
    user: LoggedInUser,
    group_id: OptionalRowId = None,
    game_id: OptionalRowId = None,
    year: Annotated[int | None, Query(ge=EARLIEST_MATCH_DATE.year, le=MAXIMUM_YEAR)] = None,
) -> PersonalStatistics:
    return statistics_service.get_personal_statistics(
        database_session, user, group_id=group_id, game_id=game_id, year=year
    )


@router.get("/groups/{group_id}/statistics")
def read_group_statistics(
    group_id: RowId, database_session: DatabaseSession, user: LoggedInUser
) -> GroupStatistics:
    return statistics_service.get_group_statistics(database_session, user, group_id)


@router.get("/achievements")
def read_achievements(
    database_session: DatabaseSession, user: LoggedInUser
) -> list[AchievementProgress]:
    return statistics_service.list_achievements(database_session, user)
