import pytest

from app.services.game_names import count_allowed_typing_errors, have_same_numbers


@pytest.mark.parametrize(
    ("first_name", "second_name", "expected"),
    [
        ("Poker", "Poker 2", False),
        ("Poker 2", "Poker 3", False),
        ("Poker 2", "Póker 02", True),
        ("7 Wonders", "7 Wonder", True),
        ("Azul", "Asul", True),
        ("", "", True),
    ],
)
def test_different_numbers_mean_different_games(
    first_name: str, second_name: str, expected: bool
) -> None:
    assert have_same_numbers(first_name, second_name) is expected


@pytest.mark.parametrize(
    ("name", "expected"), [("", 0), ("Uno", 0), ("Azul", 1), ("Splendor", 1), ("Pandemics", 2)]
)
def test_longer_names_allow_more_typing_errors(name: str, expected: int) -> None:
    assert count_allowed_typing_errors(name) == expected
