from dataclasses import dataclass
from datetime import timedelta

from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import RateLimitedAction
from app.core.errors import TooManyAttemptsError
from app.core.security import hash_token
from app.crud.authentication import (
    add_rate_limit_event,
    count_rate_limit_events,
    delete_rate_limit_events_before,
)


@dataclass(frozen=True)
class RateLimit:
    maximum_attempts: int
    window: timedelta


RATE_LIMITS = {
    RateLimitedAction.LOGIN: RateLimit(10, timedelta(minutes=15)),
    RateLimitedAction.REGISTRATION: RateLimit(10, timedelta(hours=1)),
    RateLimitedAction.PASSWORD_RESET_REQUEST: RateLimit(3, timedelta(hours=1)),
    # The app searches while the person writes, so one game can take several requests.
    RateLimitedAction.BGG_REQUEST: RateLimit(300, timedelta(hours=1)),
    RateLimitedAction.EMAIL_INVITATION: RateLimit(20, timedelta(days=1)),
}


def ensure_attempt_is_allowed(
    database_session: Session, action: RateLimitedAction, origin: str
) -> None:
    rate_limit = RATE_LIMITS[action]
    recent_attempts = count_rate_limit_events(
        database_session, action, hash_token(origin), get_current_time() - rate_limit.window
    )
    if recent_attempts >= rate_limit.maximum_attempts:
        raise TooManyAttemptsError


def record_attempt(database_session: Session, action: RateLimitedAction, origin: str) -> None:
    """Saved at once, because a failed attempt undoes everything else in the request."""
    current_time = get_current_time()
    delete_rate_limit_events_before(
        database_session, action, current_time - RATE_LIMITS[action].window
    )
    add_rate_limit_event(database_session, action, hash_token(origin), current_time)
    database_session.commit()
