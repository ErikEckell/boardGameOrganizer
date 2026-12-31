import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from tests.conftest import Member
from tests.integration.helpers import add_game, insert_games, list_game_names

LISTS = ["collection", "favorites", "wishlist"]


@pytest.mark.parametrize("game_list", LISTS)
def test_adding_and_removing_can_be_repeated(
    ana: Member, game_list: str, database_session: Session
) -> None:
    game_id, _ = insert_games(database_session, "Azul", "Scythe")
    path = f"/api/games/{game_id}/lists/{game_list}"

    for _ in range(2):
        assert ana.put(path).status_code == status.HTTP_204_NO_CONTENT
    assert list_game_names(ana, list=game_list) == ["Azul"]

    for _ in range(2):
        assert ana.delete(path).status_code == status.HTTP_204_NO_CONTENT
    assert list_game_names(ana, list=game_list) == []


def test_lists_are_personal(ana: Member, erik: Member) -> None:
    game_id = add_game(ana, "Azul", game_list="collection").json()["id"]

    assert list_game_names(erik, list="collection") == []
    assert erik.get(f"/api/games/{game_id}").json()["is_in_collection"] is False


def test_favorites_do_not_depend_on_the_collection(ana: Member) -> None:
    game_id = add_game(ana, "Azul", game_list="favorites").json()["id"]
    assert list_game_names(ana, list="collection") == []

    ana.put(f"/api/games/{game_id}/lists/collection")
    ana.delete(f"/api/games/{game_id}/lists/collection")

    assert list_game_names(ana, list="favorites") == ["Azul"]


def test_an_owned_game_leaves_the_wishlist_and_cannot_return(ana: Member) -> None:
    game_id = add_game(ana, "Azul", game_list="wishlist").json()["id"]

    ana.put(f"/api/games/{game_id}/lists/collection")
    wished_again = ana.put(f"/api/games/{game_id}/lists/wishlist")

    assert list_game_names(ana, list="wishlist") == []
    assert wished_again.status_code == status.HTTP_409_CONFLICT


def test_lists_can_be_searched(ana: Member, database_session: Session) -> None:
    game_id, _ = insert_games(database_session, "Azul", "Azul: Vidrieras de Sintra")
    ana.put(f"/api/games/{game_id}/lists/collection")

    assert list_game_names(ana, list="collection", search="azul") == ["Azul"]


def test_lists_need_a_session(
    ana: Member, api_client: TestClient, database_session: Session
) -> None:
    [game_id] = insert_games(database_session, "Azul")

    responses = [
        api_client.get("/api/games", params={"list": "collection"}),
        api_client.put(f"/api/games/{game_id}/lists/favorites"),
        api_client.delete(f"/api/games/{game_id}/lists/favorites"),
    ]

    assert {response.status_code for response in responses} == {status.HTTP_401_UNAUTHORIZED}


def test_unknown_game_or_list(ana: Member, database_session: Session) -> None:
    [game_id] = insert_games(database_session, "Azul")

    unknown_game = ana.put("/api/games/999999999/lists/favorites")
    unknown_list = ana.put(f"/api/games/{game_id}/lists/otra")

    assert unknown_game.status_code == status.HTTP_404_NOT_FOUND
    assert unknown_list.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
