from decimal import Decimal
from typing import Any

import pytest
from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.models.game import GameExpansion
from tests.conftest import Member
from tests.integration.helpers import insert_games, insert_group, insert_list_entries


def read_group_games(member: Member, group_id: int, **filters: str) -> list[dict[str, Any]]:
    games = member.get(f"/api/groups/{group_id}/games", params=filters).json()["games"]
    assert isinstance(games, list)
    return games


def test_each_game_appears_once_with_all_its_owners(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    azul, scythe = insert_games(database_session, "Azul", "Scythe")
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, azul)
    insert_list_entries(database_session, GameList.COLLECTION, erik.user_id, azul, scythe)

    games = read_group_games(ana, group_id)

    assert [(game["name"], game["owners"]) for game in games] == [
        ("Azul", ["ana", "erik"]),
        ("Scythe", ["erik"]),
    ]
    assert [game["is_in_collection"] for game in games] == [True, False]
    assert [game["name"] for game in read_group_games(ana, group_id, search="scyte")] == ["Scythe"]


def test_games_of_people_outside_the_group_are_not_shown(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    game_ids = insert_games(database_session, "Azul")
    insert_list_entries(database_session, GameList.COLLECTION, erik.user_id, *game_ids)

    erik.delete(f"/api/groups/{group_id}/members/{erik.user_id}")

    assert read_group_games(ana, group_id) == []


def test_wishlist_tells_when_someone_already_has_the_game(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    game_ids = insert_games(database_session, "Azul")
    insert_list_entries(database_session, GameList.WISHLIST, ana.user_id, *game_ids)
    insert_list_entries(database_session, GameList.COLLECTION, erik.user_id, *game_ids)

    [game] = read_group_games(erik, group_id, list="wishlist")

    assert (game["wishers"], game["owners"]) == (["ana"], ["erik"])


def test_personal_favorites_are_not_a_group_list(ana: Member, database_session: Session) -> None:
    group_id = insert_group(database_session, ana.user_id)

    assert ana.get(f"/api/groups/{group_id}/games", params={"list": "favorites"}).is_error


@pytest.mark.parametrize(
    ("filters", "expected"),
    [
        ({}, ["Azul", "Casero", "Sky Team"]),
        ({"players": 2}, ["Azul", "Casero", "Sky Team"]),
        ({"players": 4}, ["Azul", "Casero"]),
        ({"players": 5}, ["Casero"]),
        ({"minutes": 44}, ["Casero", "Sky Team"]),
        ({"minutes": 45}, ["Azul", "Casero", "Sky Team"]),
        ({"mode": "cooperative"}, ["Sky Team"]),
        ({"players": 2, "minutes": 15, "mode": "cooperative"}, ["Sky Team"]),
    ],
)
def test_suggestions_fit_the_table(
    ana: Member, database_session: Session, filters: dict[str, Any], expected: list[str]
) -> None:
    [azul] = insert_games(
        database_session,
        "Azul",
        minimum_players=2,
        maximum_players=4,
        minimum_playing_minutes=30,
        maximum_playing_minutes=45,
    )
    [sky_team] = insert_games(
        database_session,
        "Sky Team",
        minimum_players=2,
        maximum_players=2,
        minimum_playing_minutes=15,
        default_match_mode="cooperative",
    )
    homemade, expansion, _ = insert_games(database_session, "Casero", "Azul Extra", "De otra")
    database_session.add(GameExpansion(base_game_id=azul, expansion_game_id=expansion))
    insert_list_entries(
        database_session, GameList.COLLECTION, ana.user_id, azul, sky_team, homemade, expansion
    )

    games = ana.get("/api/game-suggestions", params=filters).json()

    assert [game["name"] for game in games] == expected


@pytest.mark.parametrize(
    ("difficulty", "expected"),
    [
        ("easy", ["Casero", "Fácil"]),
        ("medium", ["Casero", "Media alta", "Media baja"]),
        ("hard", ["Casero", "Difícil"]),
    ],
)
def test_suggestions_by_difficulty_keep_the_games_without_it(
    ana: Member, database_session: Session, difficulty: str, expected: list[str]
) -> None:
    weights = {
        "Fácil": Decimal("1.99"),
        "Media baja": Decimal("2.00"),
        "Media alta": Decimal("2.99"),
        "Difícil": Decimal("3.00"),
        "Casero": None,
    }
    for name, weight in weights.items():
        game_ids = insert_games(database_session, name, complexity_weight=weight)
        insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, *game_ids)

    games = ana.get("/api/game-suggestions", params={"difficulty": difficulty}).json()

    assert [game["name"] for game in games] == expected
    assert ana.get("/api/game-suggestions", params={"difficulty": "extreme"}).is_error


def test_suggestions_of_a_group_include_everyone(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    game_ids = insert_games(database_session, "Azul")
    insert_list_entries(database_session, GameList.COLLECTION, erik.user_id, *game_ids)

    group_games = ana.get("/api/game-suggestions", params={"group_id": group_id}).json()

    assert [(game["name"], game["owners"]) for game in group_games] == [("Azul", ["erik"])]
    assert ana.get("/api/game-suggestions").json() == []
    assert ana.get("/api/game-suggestions", params={"players": 0}).is_error
