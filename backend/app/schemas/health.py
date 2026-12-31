from enum import StrEnum

from pydantic import BaseModel


class ServiceStatus(StrEnum):
    AVAILABLE = "available"
    UNAVAILABLE = "unavailable"


class HealthReport(BaseModel):
    database: ServiceStatus
