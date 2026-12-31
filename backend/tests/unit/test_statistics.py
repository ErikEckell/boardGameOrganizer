from datetime import date
from decimal import Decimal
from typing import Any

import pytest

from app.core.achievements import ACHIEVEMENTS, AchievementMetric
from app.core.enums import MatchMode
from app.crud.statistics import GroupResultRow, PlayedMatchRow
from app.schemas.statistics import PersonalStatistics
from app.services.statistics import (
    calculate_group_statistics,
    calculate_personal_statistics,
    count_results,
    measure_win_streaks,
)


def build_row(match_id: int, **changes: Any) -> PlayedMatchRow:
    values: dict[str, Any] = {
        "match_id": match_id,
        "game_id": 1,
        "game_name": "Azul",
        "played_on": date(2026, 5, 1),
        "mode": MatchMode.COMPETITIVE,
        "duration_minutes": None,
        "is_winner": False,
        "score": None,
        "thumbnail_url": None,
        **changes,
    }
    return PlayedMatchRow(**values)


def calculate(*rows: PlayedMatchRow, year: int | None = None) -> PersonalStatistics:
    return calculate_personal_statistics(rows, year, [], [])


def build_group_row(match_id: int, player_id: int, **changes: Any) -> GroupResultRow:
    values: dict[str, Any] = {
        "match_id": match_id,
        "game_id": 1,
        "game_name": "Azul",
        "duration_minutes": 30,
        "mode": MatchMode.COMPETITIVE,
        "player_id": player_id,
        "player_name": f"player {player_id}",
        "is_winner": False,
        **changes,
    }
    return GroupResultRow(**values)


def test_without_matches_there_is_nothing_to_divide() -> None:
    statistics = calculate()

    assert statistics.match_count == 0
    assert statistics.competitive.win_percentage is None
    assert statistics.busiest_month is None
    assert statistics.years == []


@pytest.mark.parametrize(
    ("results", "percentage"),
    [
        ([], None),
        ([False], 0),
        ([True], 100),
        ([True, False, False], 33),
        ([True, True, False], 67),
    ],
)
def test_win_percentage(results: list[bool], percentage: int | None) -> None:
    assert count_results(results).win_percentage == percentage


@pytest.mark.parametrize(
    ("results", "streaks"),
    [
        ([], (0, 0)),
        ([True], (1, 1)),
        ([True, True, False], (0, 2)),
        ([True, False, True, True, True], (3, 3)),
        ([True, True, True, False, True], (1, 3)),
    ],
)
def test_win_streaks(results: list[bool], streaks: tuple[int, int]) -> None:
    assert measure_win_streaks(results) == streaks


def test_cooperative_matches_are_counted_apart_and_do_not_break_a_streak() -> None:
    statistics = calculate(
        build_row(1, is_winner=True),
        build_row(2, mode=MatchMode.COOPERATIVE, is_winner=False),
        build_row(3, mode=MatchMode.TEAM_BASED, is_winner=True),
    )

    assert (statistics.competitive.match_count, statistics.competitive.win_count) == (2, 2)
    assert (statistics.cooperative.match_count, statistics.cooperative.win_count) == (1, 0)
    assert (statistics.current_win_streak, statistics.best_win_streak) == (2, 2)


def test_games_are_sorted_by_matches_and_keep_their_best_score() -> None:
    statistics = calculate(
        build_row(1, score=Decimal("-3.5")),
        build_row(2, score=Decimal("-10")),
        build_row(3, game_id=2, game_name="Scythe", duration_minutes=90),
        build_row(4, game_id=3, game_name="brass", duration_minutes=60, is_winner=True),
    )

    assert [played.game.name for played in statistics.most_played_games] == [
        "Azul",
        "brass",
        "Scythe",
    ]
    assert [played.best_score for played in statistics.most_played_games] == [-3.5, None, None]
    assert (statistics.minutes_played, statistics.distinct_game_count) == (150, 3)


def test_a_year_only_counts_its_own_matches_but_lists_every_year() -> None:
    rows = [
        build_row(1, played_on=date(2025, 12, 31), is_winner=True),
        build_row(2, played_on=date(2026, 1, 1)),
        build_row(3, played_on=date(2026, 6, 1)),
        build_row(4, played_on=date(2026, 6, 30)),
    ]

    statistics = calculate(*rows, year=2026)

    assert (statistics.match_count, statistics.competitive.win_count) == (3, 0)
    assert (statistics.busiest_month, statistics.years) == (6, [2026, 2025])
    assert calculate(*rows, year=2020).match_count == 0


def test_a_group_match_is_counted_once_however_many_played() -> None:
    statistics = calculate_group_statistics(
        [
            build_group_row(1, 10, is_winner=True),
            build_group_row(1, 11),
            build_group_row(2, 10),
            build_group_row(2, 11, is_winner=True),
            build_group_row(3, 12, is_winner=True),
            build_group_row(4, 10, mode=MatchMode.COOPERATIVE, is_winner=True, game_id=2),
        ]
    )

    assert (statistics.match_count, statistics.minutes_played) == (4, 120)
    assert [game.id for game in statistics.most_played_games] == [1, 2]
    # With the same wins, whoever needed fewer matches comes first.
    assert [(player.name, player.win_count) for player in statistics.players] == [
        ("player 12", 1),
        ("player 10", 1),
        ("player 11", 1),
    ]


def test_achievements_are_possible_and_have_their_own_code() -> None:
    codes = [achievement.code for achievement in ACHIEVEMENTS]

    assert len(set(codes)) == len(codes)
    assert all(achievement.goal > 0 for achievement in ACHIEVEMENTS)
    assert {achievement.metric for achievement in ACHIEVEMENTS} == set(AchievementMetric)
