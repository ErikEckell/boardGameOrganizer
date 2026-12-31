from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.models.game import GameExpansion
from tests.conftest import Member, MemberFactory
from tests.integration.helpers import insert_games, insert_group, insert_list_entries


@pytest.fixture
def azul(ana: Member, database_session: Session) -> int:
    """A game that Ana owns."""
    [game_id] = insert_games(database_session, "Azul")
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, game_id)
    return game_id


def build_side(*player_ids: int, is_winner: bool = False, **changes: Any) -> dict[str, Any]:
    return {"player_ids": player_ids, "is_winner": is_winner, **changes}


def save_match(
    member: Member,
    game_id: int,
    *player_sides: dict[str, Any],
    mode: str = "competitive",
    **changes: Any,
) -> Response:
    form = {
        "game_id": game_id,
        "played_on": "2026-12-01",
        "mode": mode,
        "sides": player_sides,
        **changes,
    }
    return member.post("/api/matches", json=form)


def add_guest(member: Member, name: str) -> int:
    player_id = member.post("/api/guests", json={"name": name}).json()["player_id"]
    assert isinstance(player_id, int)
    return player_id


def read_winners(match: dict[str, Any]) -> list[str]:
    return [
        player["name"] for side in match["sides"] if side["is_winner"] for player in side["players"]
    ]


def test_competitive_match_with_a_guest_scores_and_a_tie(ana: Member, azul: int) -> None:
    luis = add_guest(ana, "Luis")
    marta = add_guest(ana, "Marta")

    response = save_match(
        ana,
        azul,
        build_side(ana.player_id, is_winner=True, score=61.5),
        build_side(luis, is_winner=True, score=61.5),
        build_side(marta, score=-3),
        duration_minutes=45,
        notes="  Con lluvia  ",
    )

    assert response.status_code == status.HTTP_201_CREATED, response.text
    match = ana.get(f"/api/matches/{response.json()['id']}").json()
    assert match == response.json()
    assert read_winners(match) == ["ana", "Luis"]
    assert [side["score"] for side in match["sides"]] == [61.5, 61.5, -3]
    assert (match["is_won"], match["notes"], match["duration_minutes"]) == (True, "Con lluvia", 45)
    assert match["sides"][1]["players"] == [
        {"player_id": luis, "name": "Luis", "is_guest": True, "can_invite": True}
    ]


@pytest.mark.parametrize("is_won", [True, False])
def test_cooperative_match_is_won_or_lost_together(ana: Member, azul: int, is_won: bool) -> None:
    luis = add_guest(ana, "Luis")

    match = save_match(
        ana, azul, build_side(ana.player_id, luis, is_winner=is_won), mode="cooperative"
    ).json()

    assert match["is_won"] is is_won
    assert read_winners(match) == (["ana", "Luis"] if is_won else [])


def test_team_match_gives_the_victory_to_the_whole_team(
    ana: Member, erik: Member, azul: int, database_session: Session
) -> None:
    insert_group(database_session, ana.user_id, erik.user_id)
    luis, marta = add_guest(ana, "Luis"), add_guest(ana, "Marta")

    match = save_match(
        ana,
        azul,
        build_side(ana.player_id, luis, name="Rojos"),
        build_side(erik.player_id, marta, is_winner=True, name="  "),
        mode="team_based",
    ).json()

    assert read_winners(match) == ["erik", "Marta"]
    assert [side["name"] for side in match["sides"]] == ["Rojos", None]
    assert match["is_won"] is False
    assert erik.get(f"/api/matches/{match['id']}").json()["is_won"] is True


def test_someone_can_play_alone_and_lose(ana: Member, azul: int) -> None:
    assert save_match(ana, azul, build_side(ana.player_id)).json()["is_won"] is False


def test_someone_can_save_a_match_without_playing(ana: Member, azul: int) -> None:
    luis = add_guest(ana, "Luis")

    assert save_match(ana, azul, build_side(luis, is_winner=True)).json()["is_won"] is None


@pytest.mark.parametrize(
    ("mode", "players_by_side", "has_winner"),
    [
        ("competitive", [["ana"], ["ana"]], True),
        ("competitive", [["ana", "luis"], ["marta"]], True),
        ("competitive", [["ana"], ["luis"]], False),
        ("cooperative", [["ana"], ["luis"]], True),
        ("cooperative", [["ana", "ana"]], True),
        ("team_based", [["ana", "luis"]], True),
        ("team_based", [["ana"], ["luis"]], False),
        ("team_based", [["ana", "luis"], ["luis"]], True),
    ],
)
def test_impossible_sides_are_rejected(
    ana: Member, azul: int, mode: str, players_by_side: list[list[str]], has_winner: bool
) -> None:
    players = {
        "ana": ana.player_id,
        "luis": add_guest(ana, "Luis"),
        "marta": add_guest(ana, "Marta"),
    }
    sides = [
        build_side(*[players[name] for name in names], is_winner=has_winner and position == 0)
        for position, names in enumerate(players_by_side)
    ]

    response = save_match(ana, azul, *sides, mode=mode)

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert list(response.json()["field_errors"]) == ["sides"]


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"played_on": str(datetime.now(UTC).date() + timedelta(days=2))}, "played_on"),
        ({"played_on": "1899-12-31"}, "played_on"),
        ({"played_on": "2026-02-30"}, "played_on"),
        ({"duration_minutes": 0}, "duration_minutes"),
        ({"notes": "a" * 2001}, "notes"),
        ({"sides": []}, "sides"),
        ({"game_id": 999_999_999}, "game_id"),
    ],
)
def test_invalid_match_is_explained(
    ana: Member, azul: int, changes: dict[str, Any], field: str
) -> None:
    form = {"game_id": azul, **changes}

    response = save_match(ana, form.pop("game_id"), build_side(ana.player_id), **form)

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert list(response.json()["field_errors"]) == [field]


@pytest.mark.parametrize("score", [1.234, 1_000_001, "muchos"])
def test_invalid_score_is_rejected(ana: Member, azul: int, score: float | str) -> None:
    assert save_match(ana, azul, build_side(ana.player_id, score=score)).is_error


def test_today_and_tomorrow_in_other_time_zones_are_accepted(ana: Member, azul: int) -> None:
    tomorrow = str(datetime.now(UTC).date() + timedelta(days=1))

    response = save_match(ana, azul, build_side(ana.player_id), played_on=tomorrow)

    assert response.status_code == status.HTTP_201_CREATED


def test_games_come_from_the_collections_of_the_groups(
    ana: Member, erik: Member, azul: int, database_session: Session
) -> None:
    not_mine = save_match(erik, azul, build_side(erik.player_id))
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    from_my_group = save_match(erik, azul, build_side(erik.player_id))
    inside_the_group = save_match(erik, azul, build_side(erik.player_id), group_id=group_id)

    assert list(not_mine.json()["field_errors"]) == ["game_id"]
    assert from_my_group.status_code == status.HTTP_201_CREATED
    assert inside_the_group.json()["group"] == {"id": group_id, "name": "Los jueves"}
    options = erik.get("/api/match-options/games", params={"search": "azul"}).json()
    assert [game["name"] for game in options["games"]] == ["Azul"]


def test_strangers_and_guests_of_others_cannot_be_added(
    ana: Member, erik: Member, azul: int
) -> None:
    guest_of_erik = add_guest(erik, "Luis")

    for player_id in (erik.player_id, guest_of_erik, 999_999_999):
        response = save_match(ana, azul, build_side(player_id, is_winner=True))
        assert list(response.json()["field_errors"]) == ["sides"]


def test_expansions_must_belong_to_the_game(
    ana: Member, azul: int, database_session: Session
) -> None:
    expansion, unrelated = insert_games(database_session, "Azul Extra", "Scythe")
    database_session.add(GameExpansion(base_game_id=azul, expansion_game_id=expansion))
    database_session.commit()

    valid = save_match(
        ana, azul, build_side(ana.player_id), expansion_game_ids=[expansion, expansion]
    )
    invalid = save_match(ana, azul, build_side(ana.player_id), expansion_game_ids=[unrelated])

    assert valid.json()["expansions"] == [{"id": expansion, "name": "Azul Extra"}]
    assert list(invalid.json()["field_errors"]) == ["expansion_game_ids"]


def test_personal_matches_are_only_for_those_who_played(
    ana: Member, erik: Member, create_member: MemberFactory, azul: int, database_session: Session
) -> None:
    eva = create_member("eva")
    group_id = insert_group(database_session, ana.user_id, erik.user_id, eva.user_id)
    match_id = save_match(
        ana, azul, build_side(ana.player_id, is_winner=True), build_side(erik.player_id)
    ).json()["id"]

    assert erik.get(f"/api/matches/{match_id}").json()["can_edit"] is False
    assert eva.get(f"/api/matches/{match_id}").status_code == status.HTTP_404_NOT_FOUND
    assert eva.get("/api/matches").json()["matches"] == []
    group_matches = eva.get("/api/matches", params={"group_id": group_id}).json()
    assert group_matches["matches"] == []


def test_group_matches_stay_when_someone_leaves(
    ana: Member, erik: Member, create_member: MemberFactory, azul: int, database_session: Session
) -> None:
    eva = create_member("eva")
    group_id = insert_group(database_session, ana.user_id, erik.user_id, eva.user_id)
    match_id = save_match(
        ana,
        azul,
        build_side(ana.player_id, is_winner=True),
        build_side(erik.player_id),
        group_id=group_id,
    ).json()["id"]
    assert eva.get(f"/api/matches/{match_id}").status_code == status.HTTP_200_OK

    for member in (erik, eva):
        member.delete(f"/api/groups/{group_id}/members/{member.user_id}")

    assert erik.get(f"/api/matches/{match_id}").status_code == status.HTTP_200_OK
    assert eva.get(f"/api/matches/{match_id}").status_code == status.HTTP_404_NOT_FOUND
    assert len(ana.get("/api/matches", params={"group_id": group_id}).json()["matches"]) == 1
    ana.delete(f"/api/groups/{group_id}")
    assert ana.get(f"/api/matches/{match_id}").json()["group"] is None


def test_only_its_creator_changes_a_match(
    ana: Member, erik: Member, azul: int, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    match_id = save_match(
        ana, azul, build_side(ana.player_id, is_winner=True), build_side(erik.player_id)
    ).json()["id"]
    path = f"/api/matches/{match_id}"
    form = {
        "game_id": azul,
        "played_on": "2026-11-30",
        "mode": "cooperative",
        "sides": [build_side(ana.player_id, erik.player_id, is_winner=True)],
    }
    assert erik.put(path, json=form).status_code == status.HTTP_403_FORBIDDEN
    assert erik.delete(path).status_code == status.HTTP_403_FORBIDDEN

    # What the match already had is still valid after both stop sharing a group.
    erik.delete(f"/api/groups/{group_id}/members/{erik.user_id}")
    ana.delete(f"/api/games/{azul}/lists/collection")
    edited = ana.put(path, json=form).json()

    assert (edited["played_on"], read_winners(edited)) == ("2026-11-30", ["ana", "erik"])
    assert ana.delete(path).status_code == status.HTTP_204_NO_CONTENT
    assert ana.get(path).status_code == status.HTTP_404_NOT_FOUND


def test_matches_are_listed_from_the_most_recent(ana: Member, azul: int) -> None:
    for day in (3, 5, 4):
        save_match(ana, azul, build_side(ana.player_id), played_on=str(date(2026, 12, day)))

    page = ana.get("/api/matches", params={"game_id": azul}).json()

    assert [match["played_on"][-2:] for match in page["matches"]] == ["05", "04", "03"]
    assert page["has_more"] is False


def test_available_players_start_with_yourself_and_recent_ones(
    ana: Member, erik: Member, azul: int, database_session: Session
) -> None:
    insert_group(database_session, ana.user_id, erik.user_id)
    add_guest(ana, "Berta")
    luis = add_guest(ana, "Luis")
    save_match(ana, azul, build_side(luis, is_winner=True))

    players = ana.get("/api/match-options/players").json()

    assert [player["name"] for player in players] == ["ana", "Luis", "Berta", "erik"]
    assert [player["is_current_user"] for player in players] == [True, False, False, False]
    assert "@" not in str(players)


def test_matches_need_a_session(api_client: TestClient) -> None:
    for path in ("/api/matches", "/api/matches/1", "/api/match-options/players"):
        assert api_client.get(path).status_code == status.HTTP_401_UNAUTHORIZED
