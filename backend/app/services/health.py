import logging

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.crud.health import run_database_probe
from app.schemas.health import HealthReport, ServiceStatus

logger = logging.getLogger(__name__)


def build_health_report(database_session: Session) -> HealthReport:
    try:
        run_database_probe(database_session)
    except SQLAlchemyError as error:
        # The error text can include the database host, so only its type is logged.
        logger.error("Database probe failed: %s", type(error).__name__)
        return HealthReport(database=ServiceStatus.UNAVAILABLE)
    return HealthReport(database=ServiceStatus.AVAILABLE)
