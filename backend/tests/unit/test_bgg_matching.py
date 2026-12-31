import pytest

from app.core.enums import MatchMode
from app.integrations.bgg.parser import BggSearchResult
from app.models.game import Game
from app.services.bgg_matching import (
    can_be_same_players,
    find_identical_results,
    find_similar_results,
    prefer_same_year,
)
from tests.bgg_examples import build_bgg_game


def build_results(*names: str) -> list[BggSearchResult]:
    return [
        BggSearchResult(bgg_id=position, name=name, year_published=None, is_expansion=False)
        for position, name in enumerate(names, start=1)
    ]


@pytest.mark.parametrize(
    ("written_name", "bgg_name", "is_identical"),
    [
        ("azul jardines de   la reina", "Azul: Jardines de la Reina", True),
        ("Codigo secreto", "Código Secreto", True),
        ("Poker", "Poker 2", False),
        ("Azul", "Azul: Jardines de la Reina", False),
        ("Poker 2", "Poker II", False),
    ],
)
def test_identical_names(written_name: str, bgg_name: str, is_identical: bool) -> None:
    assert bool(find_identical_results(written_name, build_results(bgg_name))) is is_identical


@pytest.mark.parametrize(
    ("written_name", "bgg_name", "is_similar"),
    [
        ("Asul", "Azul", True),
        ("Poker 2", "Poker II", True),
        ("Poker 2", "Poker", False),
        ("Poker 2", "Poker 3", False),
        ("Azul", "Scythe", False),
    ],
)
def test_similar_names(written_name: str, bgg_name: str, is_similar: bool) -> None:
    assert bool(find_similar_results(written_name, build_results(bgg_name))) is is_similar


@pytest.mark.parametrize(
    ("written_year", "years", "expected_ids"),
    [
        (2018, (1974, 2018), [2]),
        (None, (1974, 2018), [1, 2]),
        (None, (1974, None), [1, 2]),
        (2000, (1974, 2018), [1, 2]),
        (2018, (2018, 2018), [1, 2]),
        (2018, (), []),
    ],
)
def test_the_year_tells_apart_games_with_the_same_name(
    written_year: int | None, years: tuple[int | None, ...], expected_ids: list[int]
) -> None:
    results = [
        BggSearchResult(bgg_id=position, name="Decrypto", year_published=year, is_expansion=False)
        for position, year in enumerate(years, start=1)
    ]

    assert [result.bgg_id for result in prefer_same_year(written_year, results)] == expected_ids


def test_most_similar_names_come_first() -> None:
    results = find_similar_results("Carcasonne", build_results("Carcassone Mini", "Carcassonne"))

    assert results[0].name == "Carcassonne"


@pytest.mark.parametrize(
    ("written", "from_bgg", "is_possible"),
    [
        ((None, None), (2, 4), True),
        ((2, 4), (None, None), True),
        ((4, 6), (2, 4), True),
        ((5, 6), (2, 4), False),
        ((1, 1), (2, 4), False),
        ((None, 1), (2, None), False),
    ],
)
def test_number_of_players_can_contradict(
    written: tuple[int | None, int | None],
    from_bgg: tuple[int | None, int | None],
    is_possible: bool,
) -> None:
    game = Game(
        default_match_mode=MatchMode.COMPETITIVE,
        minimum_players=written[0],
        maximum_players=written[1],
    )
    bgg_game = build_bgg_game(1, "Azul", minimum_players=from_bgg[0], maximum_players=from_bgg[1])

    assert can_be_same_players(game, bgg_game) is is_possible
