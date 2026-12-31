from datetime import datetime

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session, joinedload

from app.core.enums import EmailActionPurpose, RateLimitedAction
from app.models.authentication import EmailActionToken, LoginSession, RateLimitEvent
from app.models.user import Guest, User


def add_login_session(
    database_session: Session, user: User, token_hash: str, expires_at: datetime
) -> None:
    database_session.add(LoginSession(user=user, token_hash=token_hash, expires_at=expires_at))
    database_session.flush()


def find_user_by_session(
    database_session: Session, token_hash: str, current_time: datetime
) -> User | None:
    return database_session.scalar(
        select(User)
        .join(LoginSession, LoginSession.user_id == User.id)
        .where(LoginSession.token_hash == token_hash, LoginSession.expires_at > current_time)
    )


def delete_login_session(database_session: Session, token_hash: str) -> None:
    database_session.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash))


def delete_login_sessions_of_user(database_session: Session, user_id: int) -> None:
    database_session.execute(delete(LoginSession).where(LoginSession.user_id == user_id))


def delete_expired_login_sessions(
    database_session: Session, user_id: int, current_time: datetime
) -> None:
    database_session.execute(
        delete(LoginSession).where(
            LoginSession.user_id == user_id, LoginSession.expires_at <= current_time
        )
    )


def add_email_action_token(
    database_session: Session,
    purpose: EmailActionPurpose,
    target: User | Guest,
    token_hash: str,
    expires_at: datetime,
) -> None:
    database_session.add(
        EmailActionToken(
            purpose=purpose,
            user=target if isinstance(target, User) else None,
            guest=target if isinstance(target, Guest) else None,
            token_hash=token_hash,
            expires_at=expires_at,
        )
    )
    database_session.flush()


def use_email_action_token(
    database_session: Session,
    purpose: EmailActionPurpose,
    token_hash: str,
    current_time: datetime,
) -> EmailActionToken | None:
    """Marks the token as used in one step, so two simultaneous requests cannot both succeed."""
    used_token_id = database_session.scalar(
        update(EmailActionToken)
        .where(
            EmailActionToken.purpose == purpose,
            EmailActionToken.token_hash == token_hash,
            EmailActionToken.expires_at > current_time,
            EmailActionToken.used_at.is_(None),
        )
        .values(used_at=current_time)
        .returning(EmailActionToken.id)
    )
    if used_token_id is None:
        return None
    return database_session.scalar(
        select(EmailActionToken)
        .options(joinedload(EmailActionToken.user), joinedload(EmailActionToken.guest))
        .where(EmailActionToken.id == used_token_id)
    )


def find_valid_email_action_token(
    database_session: Session,
    purpose: EmailActionPurpose,
    token_hash: str,
    current_time: datetime,
) -> EmailActionToken | None:
    """Only looks at the token, so it can still be used."""
    return database_session.scalar(
        select(EmailActionToken)
        .options(joinedload(EmailActionToken.user), joinedload(EmailActionToken.guest))
        .where(
            EmailActionToken.purpose == purpose,
            EmailActionToken.token_hash == token_hash,
            EmailActionToken.expires_at > current_time,
            EmailActionToken.used_at.is_(None),
        )
    )


def delete_unused_email_action_tokens(
    database_session: Session, purpose: EmailActionPurpose, user_id: int
) -> None:
    database_session.execute(
        delete(EmailActionToken).where(
            EmailActionToken.purpose == purpose,
            EmailActionToken.user_id == user_id,
            EmailActionToken.used_at.is_(None),
        )
    )


def count_rate_limit_events(
    database_session: Session, action: RateLimitedAction, origin_hash: str, since: datetime
) -> int:
    return (
        database_session.scalar(
            select(func.count())
            .select_from(RateLimitEvent)
            .where(
                RateLimitEvent.action == action,
                RateLimitEvent.origin_hash == origin_hash,
                RateLimitEvent.created_at > since,
            )
        )
        or 0
    )


def add_rate_limit_event(
    database_session: Session, action: RateLimitedAction, origin_hash: str, created_at: datetime
) -> None:
    database_session.add(
        RateLimitEvent(action=action, origin_hash=origin_hash, created_at=created_at)
    )
    database_session.flush()


def delete_rate_limit_events_before(
    database_session: Session, action: RateLimitedAction, limit_time: datetime
) -> None:
    database_session.execute(
        delete(RateLimitEvent).where(
            RateLimitEvent.action == action, RateLimitEvent.created_at <= limit_time
        )
    )
