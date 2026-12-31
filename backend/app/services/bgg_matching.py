"""Decides which game of BGG is the one a person wrote. It never talks to BGG or the database."""

import re
import unicodedata
from collections.abc import Sequence
from difflib import SequenceMatcher

from app.integrations.bgg.parser import BggGame, BggSearchResult
from app.models.game import Game
from app.services.game_names import have_same_numbers

MINIMUM_SIMILARITY = 0.75
WORD_PATTERN = re.compile(r"\w+")
ROMAN_NUMBERS = {
    "ii": "2",
    "iii": "3",
    "iv": "4",
    "v": "5",
    "vi": "6",
    "vii": "7",
    "viii": "8",
    "ix": "9",
    "x": "10",
}


def normalize_name(name: str) -> str:
    """The same rule as normalize_game_name in the database."""
    letters = unicodedata.normalize("NFKD", name.lower())
    return "".join(character for character in letters if character.isalnum())


def write_numbers_as_digits(name: str) -> str:
    return WORD_PATTERN.sub(lambda word: ROMAN_NUMBERS.get(word[0].lower(), word[0]), name)


def find_identical_results(name: str, results: Sequence[BggSearchResult]) -> list[BggSearchResult]:
    """Ignores capital letters, accents, punctuation and spaces, but never numbers or words."""
    return [result for result in results if normalize_name(result.name) == normalize_name(name)]


def prefer_same_year(
    year_published: int | None, results: Sequence[BggSearchResult]
) -> list[BggSearchResult]:
    """Tells apart games with the same name. If the year does not decide, all of them stay."""
    same_year = [result for result in results if result.year_published == year_published]
    return same_year if year_published is not None and len(same_year) == 1 else list(results)


def find_similar_results(name: str, results: Sequence[BggSearchResult]) -> list[BggSearchResult]:
    """Most similar first. "Poker 2" is never "Poker", but "Poker II" could be "Poker 2"."""
    comparable_name = write_numbers_as_digits(name)
    similarities = {
        result.bgg_id: SequenceMatcher(
            None,
            normalize_name(comparable_name),
            normalize_name(write_numbers_as_digits(result.name)),
        ).ratio()
        for result in results
        if have_same_numbers(comparable_name, write_numbers_as_digits(result.name))
    }
    return sorted(
        (result for result in results if similarities.get(result.bgg_id, 0) >= MINIMUM_SIMILARITY),
        key=lambda result: -similarities[result.bgg_id],
    )


def can_be_same_players(game: Game, bgg_game: BggGame) -> bool:
    """Whether some number of players fits both. What is not known never contradicts."""
    return not (
        (
            game.minimum_players is not None
            and bgg_game.maximum_players is not None
            and game.minimum_players > bgg_game.maximum_players
        )
        or (
            game.maximum_players is not None
            and bgg_game.minimum_players is not None
            and game.maximum_players < bgg_game.minimum_players
        )
    )
