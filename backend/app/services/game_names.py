import re

from sqlalchemy.orm import Session

from app.crud.games import find_game_id_by_identical_name, list_similar_names

MINIMUM_NAME_SIMILARITY = 0.6
MINIMUM_LENGTH_FOR_ONE_TYPING_ERROR = 4
MINIMUM_LENGTH_FOR_TWO_TYPING_ERRORS = 9
MAXIMUM_SIMILAR_GAMES = 5
NUMBER_PATTERN = re.compile(r"\d+")


def count_allowed_typing_errors(name: str) -> int:
    """In a very short name, one different letter is usually another game."""
    length = sum(character.isalnum() for character in name)
    if length >= MINIMUM_LENGTH_FOR_TWO_TYPING_ERRORS:
        return 2
    return 1 if length >= MINIMUM_LENGTH_FOR_ONE_TYPING_ERROR else 0


def have_same_numbers(first_name: str, second_name: str) -> bool:
    """ "Poker" and "Poker 2" are different games, however similar their names are."""
    first_numbers = [int(number) for number in NUMBER_PATTERN.findall(first_name)]
    second_numbers = [int(number) for number in NUMBER_PATTERN.findall(second_name)]
    return first_numbers == second_numbers


def find_similar_game_ids(database_session: Session, name: str) -> list[int]:
    """Most similar first. A game with the same name is not similar, it is the same one."""
    similar_names = list_similar_names(
        database_session,
        name,
        minimum_similarity=MINIMUM_NAME_SIMILARITY,
        maximum_typing_errors=count_allowed_typing_errors(name),
    )
    identical_game_id = find_game_id_by_identical_name(database_session, name)
    game_ids = dict.fromkeys(
        similar_name.game_id
        for similar_name in similar_names
        if have_same_numbers(similar_name.name, name) and similar_name.game_id != identical_game_id
    )
    return list(game_ids)[:MAXIMUM_SIMILAR_GAMES]
