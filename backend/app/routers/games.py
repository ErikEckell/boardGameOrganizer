from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_database_session
from app.schemas.game import GameSummary
from app.services.games import list_game_summaries

router = APIRouter(prefix="/games", tags=["games"])


@router.get("")
def list_games(
    database_session: Annotated[Session, Depends(get_database_session)],
) -> list[GameSummary]:
    return list_game_summaries(database_session)
