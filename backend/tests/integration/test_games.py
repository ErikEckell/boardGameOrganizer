from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.enums import GameNameKind, MatchMode
from app.models.game import Game, GameName
from app.services.sample_games import SAMPLE_GAMES, add_missing_sample_games
from tests.integration.helpers import list_game_names


def add_game(database_session: Session, primary_name: str, *other_names: GameName) -> None:
    database_session.add(
        Game(
            default_match_mode=MatchMode.COMPETITIVE,
            names=[GameName(name=primary_name, kind=GameNameKind.PRIMARY), *other_names],
        )
    )
    database_session.commit()


def test_games_list_is_empty_without_games(api_client: TestClient) -> None:
    response = api_client.get("/api/games")

    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"games": [], "has_more": False}


def test_games_list_shows_unknown_values_as_null(
    api_client: TestClient, database_session: Session
) -> None:
    add_game(database_session, "Juego casero")

    [game] = api_client.get("/api/games").json()["games"]

    assert game.pop("id") > 0
    assert game == {
        "name": "Juego casero",
        "year_published": None,
        "minimum_players": None,
        "maximum_players": None,
        "minimum_playing_minutes": None,
        "maximum_playing_minutes": None,
        "default_match_mode": "competitive",
        "is_expansion": False,
        "is_in_collection": False,
        "is_favorite": False,
        "is_in_wishlist": False,
        "thumbnail_url": None,
    }


def test_games_are_sorted_ignoring_capital_letters(
    api_client: TestClient, database_session: Session
) -> None:
    for name in ("Wingspan", "azul", "Scythe"):
        add_game(database_session, name)

    names = list_game_names(api_client)

    assert names == ["azul", "Scythe", "Wingspan"]


def test_each_game_appears_once_even_with_several_names(
    api_client: TestClient, database_session: Session
) -> None:
    add_game(
        database_session,
        "Azul",
        GameName(name="Azul (reedición)", kind=GameNameKind.ALTERNATIVE),
        GameName(name="Asul", kind=GameNameKind.MISSPELLING),
    )

    names = list_game_names(api_client)

    assert names == ["Azul"]


def test_sample_games_are_added_only_once(
    api_client: TestClient, database_session: Session
) -> None:
    assert add_missing_sample_games(database_session) == len(SAMPLE_GAMES)
    assert add_missing_sample_games(database_session) == 0

    assert len(list_game_names(api_client)) == len(SAMPLE_GAMES)


def test_sample_games_complete_a_partial_list(database_session: Session) -> None:
    add_game(database_session, "Azul")

    assert add_missing_sample_games(database_session) == len(SAMPLE_GAMES) - 1
