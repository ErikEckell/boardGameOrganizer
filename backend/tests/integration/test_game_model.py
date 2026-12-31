from typing import Any

import pytest
from sqlalchemy import select
from sqlalchemy.exc import DataError, IntegrityError
from sqlalchemy.orm import Session

from app.core.enums import GameNameKind, MatchMode
from app.models.game import MAXIMUM_GAME_NAME_LENGTH, Game, GameName


def build_game(**changes: Any) -> Game:
    return Game(**{"default_match_mode": MatchMode.COMPETITIVE, **changes})


@pytest.mark.parametrize(
    "valid_values",
    [
        {},
        {"minimum_players": 1, "maximum_players": 1},
        {"minimum_players": 2},
        {"maximum_players": 4},
        {"minimum_playing_minutes": 30, "maximum_playing_minutes": 30},
    ],
)
def test_game_accepts_limits_and_unknown_values(
    database_session: Session, valid_values: dict[str, int]
) -> None:
    database_session.add(build_game(**valid_values))
    database_session.flush()


@pytest.mark.parametrize(
    "invalid_values",
    [
        {"minimum_players": 0},
        {"minimum_players": 5, "maximum_players": 4},
        {"minimum_playing_minutes": 0},
        {"minimum_playing_minutes": 60, "maximum_playing_minutes": 59},
    ],
)
def test_game_rejects_impossible_values(
    database_session: Session, invalid_values: dict[str, int]
) -> None:
    database_session.add(build_game(**invalid_values))
    with pytest.raises(IntegrityError):
        database_session.flush()


@pytest.mark.parametrize("blank_name", ["", "   "])
def test_game_name_cannot_be_blank(database_session: Session, blank_name: str) -> None:
    database_session.add(build_game(names=[GameName(name=blank_name, kind=GameNameKind.PRIMARY)]))
    with pytest.raises(IntegrityError):
        database_session.flush()


def test_game_name_accepts_its_maximum_length(database_session: Session) -> None:
    longest_name = "ñ" * MAXIMUM_GAME_NAME_LENGTH
    database_session.add(build_game(names=[GameName(name=longest_name, kind=GameNameKind.PRIMARY)]))
    database_session.flush()


def test_game_name_rejects_one_character_too_many(database_session: Session) -> None:
    too_long_name = "a" * (MAXIMUM_GAME_NAME_LENGTH + 1)
    database_session.add(
        build_game(names=[GameName(name=too_long_name, kind=GameNameKind.PRIMARY)])
    )
    with pytest.raises(DataError):
        database_session.flush()


def test_game_has_one_primary_name_and_many_alternatives(database_session: Session) -> None:
    game = build_game(
        names=[
            GameName(name="Azul", kind=GameNameKind.PRIMARY),
            GameName(name="Azul (edición española)", kind=GameNameKind.ALTERNATIVE),
            GameName(name="Azul (reedición)", kind=GameNameKind.ALTERNATIVE),
        ]
    )
    database_session.add(game)
    database_session.flush()

    game.names.append(GameName(name="Asul", kind=GameNameKind.PRIMARY))
    with pytest.raises(IntegrityError):
        database_session.flush()


def test_deleting_a_game_deletes_its_names(database_session: Session) -> None:
    game = build_game(names=[GameName(name="Azul", kind=GameNameKind.PRIMARY)])
    database_session.add(game)
    database_session.flush()
    game_id = game.id

    database_session.delete(game)
    database_session.flush()

    remaining_names = database_session.scalars(select(GameName).where(GameName.game_id == game_id))
    assert remaining_names.all() == []
