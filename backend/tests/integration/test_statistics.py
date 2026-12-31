from typing import Any

from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.models.game import GameExpansion
from tests.conftest import Member, MemberFactory
from tests.integration.helpers import insert_games, insert_group, insert_list_entries
from tests.integration.test_matches import add_guest, build_side, save_match


def read_statistics(member: Member, **filters: int) -> dict[str, Any]:
    response = member.get("/api/statistics", params=filters)
    assert response.status_code == status.HTTP_200_OK, response.text
    statistics: dict[str, Any] = response.json()
    return statistics


def test_statistics_only_count_the_matches_someone_played(
    ana: Member, erik: Member, create_member: MemberFactory, database_session: Session
) -> None:
    eva = create_member("eva")
    group_id = insert_group(database_session, ana.user_id, erik.user_id, eva.user_id)
    azul, expansion, unplayed = insert_games(database_session, "Azul", "Azul Extra", "Scythe")
    database_session.add(GameExpansion(base_game_id=azul, expansion_game_id=expansion))
    insert_list_entries(
        database_session, GameList.COLLECTION, ana.user_id, azul, expansion, unplayed
    )
    luis = add_guest(ana, "Luis")
    save_match(
        ana,
        azul,
        build_side(ana.player_id, is_winner=True, score=61.5),
        build_side(luis),
        build_side(erik.player_id),
        group_id=group_id,
        duration_minutes=45,
        expansion_game_ids=[expansion],
    )
    save_match(
        ana,
        azul,
        build_side(ana.player_id),
        build_side(luis, is_winner=True),
        played_on="2025-01-31",
    )
    save_match(ana, azul, build_side(luis, is_winner=True))

    general = read_statistics(ana)
    assert (general["match_count"], general["minutes_played"]) == (2, 45)
    assert general["competitive"] == {"match_count": 2, "win_count": 1, "win_percentage": 50}
    assert general["frequent_companions"] == [
        {"name": "Luis", "match_count": 2},
        {"name": "erik", "match_count": 1},
    ]
    assert general["unplayed_games"] == [{"id": unplayed, "name": "Scythe", "thumbnail_url": None}]
    assert general["most_played_games"] == [
        {
            "game": {"id": azul, "name": "Azul", "thumbnail_url": None},
            "match_count": 2,
            "win_count": 1,
            "best_score": 61.5,
        }
    ]
    assert general["years"] == [2026, 2025]

    assert read_statistics(ana, year=2025)["competitive"]["win_count"] == 0
    assert read_statistics(ana, group_id=group_id)["match_count"] == 1
    assert read_statistics(ana, game_id=unplayed)["match_count"] == 0
    assert read_statistics(eva)["match_count"] == 0

    group = eva.get(f"/api/groups/{group_id}/statistics").json()
    assert (group["match_count"], group["minutes_played"]) == (1, 45)
    assert [player["name"] for player in group["players"]] == ["ana", "erik", "Luis"]


def test_achievements_advance_and_stop_at_their_goal(
    ana: Member, database_session: Session
) -> None:
    game_ids = insert_games(database_session, *[f"Game {number}" for number in range(11)])
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, *game_ids)
    save_match(ana, game_ids[0], build_side(ana.player_id, is_winner=True), duration_minutes=1440)

    achievements = {
        achievement["code"]: (achievement["progress"], achievement["is_unlocked"])
        for achievement in ana.get("/api/achievements").json()
    }

    assert achievements["first_match"] == (1, True)
    assert achievements["ten_matches"] == (1, False)
    assert achievements["ten_owned_games"] == (10, True)
    assert achievements["twenty_four_hours"] == (24, True)
    assert achievements["first_cooperative_win"] == (0, False)


def test_statistics_are_private(
    ana: Member, erik: Member, api_client: TestClient, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id)

    for path in (f"/api/groups/{group_id}/statistics", f"/api/statistics?group_id={group_id}"):
        assert erik.get(path).status_code == status.HTTP_404_NOT_FOUND
    for path in ("/api/statistics", "/api/achievements", f"/api/groups/{group_id}/statistics"):
        assert api_client.get(path).status_code == status.HTTP_401_UNAUTHORIZED


def test_empty_statistics(ana: Member, database_session: Session) -> None:
    group_id = insert_group(database_session, ana.user_id)

    assert read_statistics(ana)["match_count"] == 0
    group = ana.get(f"/api/groups/{group_id}/statistics").json()
    assert group == {
        "match_count": 0,
        "minutes_played": 0,
        "most_played_games": [],
        "players": [],
    }
    assert ana.get("/api/statistics", params={"year": 1}).is_error
