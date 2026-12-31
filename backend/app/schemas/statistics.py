from pydantic import BaseModel

from app.schemas.game import GameReference
from app.schemas.match import NamedItem


class ResultCount(BaseModel):
    match_count: int
    win_count: int
    win_percentage: int | None
    """Empty without matches, because it is not the same as losing them all."""


class PlayedGame(BaseModel):
    game: GameReference
    match_count: int
    win_count: int
    best_score: float | None


class Companion(BaseModel):
    name: str
    match_count: int


class PersonalStatistics(BaseModel):
    match_count: int
    distinct_game_count: int
    minutes_played: int
    """Only counts matches with a known duration."""
    competitive: ResultCount
    """Alone or in teams, against others."""
    cooperative: ResultCount
    current_win_streak: int
    """Without cooperative matches."""
    best_win_streak: int
    busiest_month: int | None
    """From 1 to 12. Only for a single year."""
    most_played_games: list[PlayedGame]
    frequent_companions: list[Companion]
    unplayed_games: list[GameReference]
    """Only in the general statistics: the whole collection, whatever the year."""
    years: list[int]
    """Years with matches, most recent first."""


class GroupPlayer(ResultCount):
    name: str


class GroupStatistics(BaseModel):
    match_count: int
    minutes_played: int
    most_played_games: list[NamedItem]
    players: list[GroupPlayer]
    """Who won most comes first. Cooperative matches are not counted here."""


class AchievementProgress(BaseModel):
    code: str
    name: str
    description: str
    goal: int
    progress: int
    """Never more than the goal."""
    is_unlocked: bool
