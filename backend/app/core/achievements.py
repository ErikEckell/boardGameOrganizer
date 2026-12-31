from dataclasses import dataclass
from enum import StrEnum


class AchievementMetric(StrEnum):
    """What each achievement counts."""

    MATCHES = "matches"
    DISTINCT_GAMES = "distinct_games"
    COMPETITIVE_WINS = "competitive_wins"
    COOPERATIVE_WINS = "cooperative_wins"
    BEST_WIN_STREAK = "best_win_streak"
    HOURS_PLAYED = "hours_played"
    COLLECTION_GAMES = "collection_games"
    REVIEWS = "reviews"


@dataclass(frozen=True)
class Achievement:
    code: str
    name: str
    description: str
    metric: AchievementMetric
    goal: int


ACHIEVEMENTS = (
    Achievement(
        "first_match", "A la mesa", "Juega tu primera partida.", AchievementMetric.MATCHES, 1
    ),
    Achievement("ten_matches", "Habitual", "Juega 10 partidas.", AchievementMetric.MATCHES, 10),
    Achievement(
        "hundred_matches", "Incansable", "Juega 100 partidas.", AchievementMetric.MATCHES, 100
    ),
    Achievement(
        "five_games",
        "Con curiosidad",
        "Juega a 5 juegos distintos.",
        AchievementMetric.DISTINCT_GAMES,
        5,
    ),
    Achievement(
        "twenty_five_games",
        "De todo un poco",
        "Juega a 25 juegos distintos.",
        AchievementMetric.DISTINCT_GAMES,
        25,
    ),
    Achievement(
        "first_win",
        "Primera victoria",
        "Gana una partida contra otros.",
        AchievementMetric.COMPETITIVE_WINS,
        1,
    ),
    Achievement(
        "first_cooperative_win",
        "Juntos se puede",
        "Gana una partida cooperativa.",
        AchievementMetric.COOPERATIVE_WINS,
        1,
    ),
    Achievement(
        "three_wins_streak",
        "En racha",
        "Gana 3 partidas seguidas, sin contar las cooperativas.",
        AchievementMetric.BEST_WIN_STREAK,
        3,
    ),
    Achievement(
        "twenty_four_hours",
        "Un día entero",
        "Suma 24 horas de juego.",
        AchievementMetric.HOURS_PLAYED,
        24,
    ),
    Achievement(
        "ten_owned_games",
        "Buena estantería",
        "Reúne 10 juegos en tu colección.",
        AchievementMetric.COLLECTION_GAMES,
        10,
    ),
    Achievement("five_reviews", "Con opinión", "Reseña 5 juegos.", AchievementMetric.REVIEWS, 5),
)
