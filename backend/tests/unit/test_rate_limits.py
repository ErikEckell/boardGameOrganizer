from datetime import timedelta

import pytest

from app.core.enums import RateLimitedAction
from app.services.rate_limits import RATE_LIMITS, RateLimit


@pytest.mark.parametrize(
    ("action", "expected"),
    [
        (RateLimitedAction.LOGIN, RateLimit(10, timedelta(minutes=15))),
        (RateLimitedAction.REGISTRATION, RateLimit(10, timedelta(hours=1))),
        (RateLimitedAction.PASSWORD_RESET_REQUEST, RateLimit(3, timedelta(hours=1))),
        (RateLimitedAction.BGG_REQUEST, RateLimit(300, timedelta(hours=1))),
        (RateLimitedAction.EMAIL_INVITATION, RateLimit(20, timedelta(days=1))),
    ],
)
def test_real_limits(action: RateLimitedAction, expected: RateLimit) -> None:
    assert RATE_LIMITS[action] == expected
