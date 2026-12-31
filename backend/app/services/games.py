from sqlalchemy.orm import Session

from app.crud.games import list_games_with_primary_name
from app.schemas.game import GameSummary


def list_game_summaries(database_session: Session) -> list[GameSummary]:
    return [
        GameSummary(
            id=game.id,
            name=primary_name,
            year_published=game.year_published,
            minimum_players=game.minimum_players,
            maximum_players=game.maximum_players,
            minimum_playing_minutes=game.minimum_playing_minutes,
            maximum_playing_minutes=game.maximum_playing_minutes,
            default_match_mode=game.default_match_mode,
        )
        for game, primary_name in list_games_with_primary_name(database_session)
    ]
