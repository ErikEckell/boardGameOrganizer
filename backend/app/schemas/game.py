from pydantic import BaseModel

from app.core.enums import MatchMode


class GameSummary(BaseModel):
    id: int
    name: str
    year_published: int | None
    minimum_players: int | None
    maximum_players: int | None
    minimum_playing_minutes: int | None
    maximum_playing_minutes: int | None
    default_match_mode: MatchMode
