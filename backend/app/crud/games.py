from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.enums import GameNameKind
from app.models.game import Game, GameName


def list_games_with_primary_name(database_session: Session) -> Sequence[tuple[Game, str]]:
    statement = (
        select(Game, GameName.name)
        .join(GameName, GameName.game_id == Game.id)
        .where(GameName.kind == GameNameKind.PRIMARY)
        .order_by(func.lower(GameName.name), Game.id)
    )
    return [(game, name) for game, name in database_session.execute(statement)]


def list_primary_names(database_session: Session) -> set[str]:
    statement = select(GameName.name).where(GameName.kind == GameNameKind.PRIMARY)
    return set(database_session.scalars(statement))


def add_games(database_session: Session, games: Sequence[Game]) -> None:
    database_session.add_all(games)
    database_session.flush()
