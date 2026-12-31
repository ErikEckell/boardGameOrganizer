from typing import Any

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.services.games import GAMES_PER_PAGE
from tests.conftest import Member
from tests.integration.helpers import (
    add_game,
    insert_games,
    list_game_names,
)

UNKNOWN_GAME_ID = 999_999_999


def test_added_game_is_shared_with_everyone(ana: Member, erik: Member) -> None:
    created = add_game(
        ana, "  Azul   real ", year_published=2017, minimum_players=2, maximum_players=4
    )
    game_id = created.json()["id"]

    assert ana.get(f"/api/games/{game_id}").json()["can_edit"] is True
    assert erik.get(f"/api/games/{game_id}").json()["can_edit"] is False
    assert erik.get(f"/api/games/{game_id}").json()["name"] == "Azul real"


@pytest.mark.parametrize(
    "repeated_name",
    [
        "Azul: Jardines de la Reina",
        "azul jardines de    la reina",
        "ÁZUL — JARDINÉS DE LA REINA!",
        "AzulJardinesDeLaReina",
    ],
)
def test_same_name_reuses_the_game(
    ana: Member, erik: Member, repeated_name: str, database_session: Session
) -> None:
    [game_id] = insert_games(database_session, "Azul: Jardines de la Reina")

    response = add_game(erik, repeated_name, game_list="collection")

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["id"] == game_id
    assert response.json()["is_in_collection"] is True
    assert list_game_names(erik) == ["Azul: Jardines de la Reina"]


@pytest.mark.parametrize(
    ("existing_name", "new_name"),
    [
        ("Poker", "Poker 2"),
        ("Azul", "Azul: Jardines de la Reina"),
        ("Uno", "Duo"),
        ("Catan", "Catan Junior"),
    ],
)
def test_different_games_are_added_without_asking(
    ana: Member, existing_name: str, new_name: str, database_session: Session
) -> None:
    insert_games(database_session, existing_name)

    assert add_game(ana, new_name).status_code == status.HTTP_201_CREATED


@pytest.mark.parametrize(
    ("existing_name", "new_name"),
    [("Asul", "Azul"), ("Carcassone", "Carcassonne"), ("Terraformng Mars", "Terraforming Mars")],
)
def test_similar_name_asks_first(
    ana: Member, existing_name: str, new_name: str, database_session: Session
) -> None:
    [game_id] = insert_games(database_session, existing_name)

    matches = ana.get("/api/games/name-matches", params={"name": new_name}).json()
    rejected = add_game(ana, new_name)

    assert matches["identical"] is None
    assert [game["id"] for game in matches["similar"]] == [game_id]
    assert rejected.status_code == status.HTTP_409_CONFLICT
    assert list_game_names(ana) == [existing_name]
    confirmed = add_game(ana, new_name, is_different_confirmed=True)
    assert confirmed.status_code == status.HTTP_201_CREATED


def test_confirming_the_right_name_renames_the_game_for_everyone(
    ana: Member, erik: Member, database_session: Session
) -> None:
    [game_id] = insert_games(database_session, "Asul")

    response = erik.post(
        f"/api/games/{game_id}/names", json={"name": "Azul", "is_correct_name": True}
    )

    assert response.json()["name"] == "Azul"
    assert list_game_names(ana) == ["Azul"]
    assert list_game_names(ana, search="asul") == ["Azul"]
    assert add_game(ana, "Asul").json()["id"] == game_id


def test_confirming_a_wrong_name_only_remembers_it(ana: Member, database_session: Session) -> None:
    [game_id] = insert_games(database_session, "Azul")
    form = {"name": "Asul", "is_correct_name": False}

    ana.post(f"/api/games/{game_id}/names", json=form)
    repeated = ana.post(f"/api/games/{game_id}/names", json=form)

    assert repeated.json()["name"] == "Azul"
    assert add_game(ana, "ASUL").json()["id"] == game_id


def test_a_game_cannot_be_renamed_to_something_unrelated(
    ana: Member, erik: Member, database_session: Session
) -> None:
    game_id, _ = insert_games(database_session, "Azul", "Azur")

    unrelated = erik.post(
        f"/api/games/{game_id}/names", json={"name": "Otra cosa", "is_correct_name": True}
    )
    taken = erik.post(f"/api/games/{game_id}/names", json={"name": "Azur", "is_correct_name": True})

    assert unrelated.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert taken.status_code == status.HTTP_409_CONFLICT
    assert erik.get(f"/api/games/{game_id}").json()["name"] == "Azul"


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"name": "   "}, "name"),
        ({"name": "?!"}, "name"),
        ({"name": "a" * 256}, "name"),
        ({"minimum_players": 0}, "minimum_players"),
        ({"minimum_players": 4, "maximum_players": 3}, "maximum_players"),
        ({"maximum_players": 1000}, "maximum_players"),
        ({"minimum_playing_minutes": 60, "maximum_playing_minutes": 30}, "maximum_playing_minutes"),
        ({"year_published": 2101}, "year_published"),
        ({"year_published": "dos mil"}, "year_published"),
        ({"base_game_id": UNKNOWN_GAME_ID}, "base_game_id"),
        ({"default_match_mode": "solitario"}, "default_match_mode"),
    ],
)
def test_invalid_game_is_explained(ana: Member, changes: dict[str, Any], field: str) -> None:
    response = ana.post(
        "/api/games", json={"name": "Azul", "default_match_mode": "competitive", **changes}
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert list(response.json()["field_errors"]) == [field]
    assert list_game_names(ana) == []


def test_limits_are_accepted(ana: Member) -> None:
    limits = {
        "minimum_players": 1,
        "maximum_players": 1,
        "minimum_playing_minutes": 1,
        "maximum_playing_minutes": 6000,
        "year_published": -2200,
    }

    assert add_game(ana, "ñ" * 255, **limits).status_code == status.HTTP_201_CREATED


def test_expansions_and_base_games_point_to_each_other(
    ana: Member, database_session: Session
) -> None:
    [base_id] = insert_games(database_session, "Wingspan")
    created = add_game(ana, "Wingspan Oceanía", base_game_id=base_id)
    expansion_id = created.json()["id"]

    base = ana.get(f"/api/games/{base_id}").json()
    expansion = ana.get(f"/api/games/{expansion_id}").json()

    assert [game["name"] for game in base["expansions"]] == ["Wingspan Oceanía"]
    assert [game["name"] for game in expansion["base_games"]] == ["Wingspan"]
    assert (base["is_expansion"], expansion["is_expansion"]) == (False, True)


def test_only_its_creator_edits_a_game(
    ana: Member, erik: Member, database_session: Session
) -> None:
    [game_id] = insert_games(
        database_session, "Azul", minimum_players=2, created_by_user_id=ana.user_id
    )
    form = {"name": "Azul mini", "default_match_mode": "cooperative"}

    assert erik.put(f"/api/games/{game_id}", json=form).status_code == status.HTTP_403_FORBIDDEN
    edited = ana.put(f"/api/games/{game_id}", json=form).json()

    assert (edited["name"], edited["minimum_players"]) == ("Azul mini", None)


def test_edit_cannot_repeat_a_name_or_expand_itself(ana: Member, database_session: Session) -> None:
    _, game_id = insert_games(database_session, "Azul", "Scythe", created_by_user_id=ana.user_id)
    form = {"name": "Scythe", "default_match_mode": "competitive"}

    repeated = ana.put(f"/api/games/{game_id}", json={**form, "name": "ÁZUL"})
    own_expansion = ana.put(f"/api/games/{game_id}", json={**form, "base_game_id": game_id})

    assert list(repeated.json()["field_errors"]) == ["name"]
    assert list(own_expansion.json()["field_errors"]) == ["base_game_id"]


def test_games_need_a_session(api_client: TestClient, database_session: Session) -> None:
    [game_id] = insert_games(database_session, "Azul")

    responses = [
        api_client.get("/api/games"),
        api_client.get("/api/games", params={"list": "collection"}),
        api_client.get(f"/api/games/{game_id}"),
        add_game(api_client, "Scythe"),
    ]

    assert {response.status_code for response in responses} == {status.HTTP_401_UNAUTHORIZED}


@pytest.mark.parametrize("game_id", [UNKNOWN_GAME_ID, 0, 2**63, "azul"])
def test_unknown_game(ana: Member, game_id: int | str) -> None:
    response = ana.get(f"/api/games/{game_id}")

    assert response.status_code in (
        status.HTTP_404_NOT_FOUND,
        status.HTTP_422_UNPROCESSABLE_CONTENT,
    )


@pytest.mark.parametrize(
    ("search", "expected"),
    [
        ("azul", ["Azul", "Azul: Jardines de la Reina"]),
        ("JARDINÉS", ["Azul: Jardines de la Reina"]),
        ("wingspam", ["Wingspan"]),
        ("  ", ["Azul", "Azul: Jardines de la Reina", "Wingspan"]),
        ("%", []),
        ("inexistente", []),
    ],
)
def test_search(ana: Member, search: str, expected: list[str], database_session: Session) -> None:
    insert_games(database_session, "Wingspan", "Azul: Jardines de la Reina", "Azul")

    assert list_game_names(ana, search=search) == expected


def test_long_lists_come_in_pages(ana: Member, database_session: Session) -> None:
    insert_games(database_session, *[f"Juego {number:03}" for number in range(GAMES_PER_PAGE + 1)])

    first_page = ana.get("/api/games").json()
    second_page = ana.get("/api/games", params={"page": 2}).json()

    assert (len(first_page["games"]), first_page["has_more"]) == (GAMES_PER_PAGE, True)
    assert (len(second_page["games"]), second_page["has_more"]) == (1, False)
    assert ana.get("/api/games", params={"page": 0}).is_error
