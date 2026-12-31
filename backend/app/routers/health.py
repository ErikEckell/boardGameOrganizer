from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_database_session
from app.schemas.health import HealthReport, ServiceStatus
from app.services.health import build_health_report

router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
def read_health(
    response: Response,
    database_session: Annotated[Session, Depends(get_database_session)],
) -> HealthReport:
    health_report = build_health_report(database_session)
    if health_report.database is ServiceStatus.UNAVAILABLE:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return health_report
