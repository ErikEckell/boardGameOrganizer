from datetime import timedelta
from decimal import Decimal
from typing import Any

import pytest
from fastapi import FastAPI, status
from fastapi.testclient import TestClient
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.config import get_settings
from app.core.enums import BggLinkStatus, GameList
from app.integrations.bgg.client import BggUnavailableError
from app.integrations.bgg.parser import BggGame, BggMechanic
from app.models.bgg_link import BggCandidate, BggPendingLink
from app.models.game import Game, GameName
from app.routers.dependencies import get_bgg_client
from app.schemas.bgg import PendingLinksReport
from app.services.bgg_links import BGG_GAMES_PER_PAGE
from app.services.bgg_pending_links import check_pending_games
from tests.bgg_examples import FakeBggClient, build_bgg_game
from tests.conftest import Member
from tests.integration.helpers import (
    add_game,
    insert_games,
    insert_list_entries,
    list_game_names,
)
from tests.integration.test_matches import build_side, save_match

AZUL_ID = 230802
AZUL = build_bgg_game(
    AZUL_ID,
    "Azul",
    alternative_names=("Azulejos", "アズール"),
    year_published=2017,
    minimum_players=2,
    maximum_players=4,
    thumbnail_url="https://cf.geekdo-images.com/azul.png",
    average_rating=Decimal("7.74"),
    mechanics=(BggMechanic(2041, "Open Drafting"),),
    expansion_bgg_ids=(2,),
)


@pytest.fixture
def bgg(application: FastAPI) -> FakeBggClient:
    client = FakeBggClient(AZUL)
    application.dependency_overrides[get_bgg_client] = lambda: client
    return client


def run_daily_task(
    database_session: Session, client: FakeBggClient, elapsed_seconds: float = 0
) -> PendingLinksReport:
    return check_pending_games(
        database_session,
        client,
        sleep=lambda _seconds: None,
        get_elapsed_seconds=lambda: elapsed_seconds,
    )


def add_from_bgg(member: Member, name: str = "Azul", **changes: Any) -> dict[str, Any]:
    form = {"bgg_id": AZUL_ID, "searched_name": name, "game_list": "collection", **changes}
    response = member.post("/api/bgg/games", json=form)
    assert response.status_code == status.HTTP_200_OK, response.text
    addition: dict[str, Any] = response.json()
    return addition


def add_by_hand(member: Member, name: str, **changes: Any) -> int:
    game_id = add_game(member, name, game_list="collection", **changes).json()["id"]
    assert isinstance(game_id, int)
    return game_id


def test_two_people_add_the_same_game_from_bgg(
    ana: Member, erik: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    [found] = ana.get("/api/bgg/games", params={"search": "azul"}).json()["games"]
    assert (found["bgg_id"], found["game_id"]) == (AZUL_ID, None)

    game = add_from_bgg(ana)["game"]
    same_game = add_from_bgg(erik)["game"]

    assert game["id"] == same_game["id"]
    assert (game["name"], game["year_published"], game["mechanics"]) == (
        "Azul",
        2017,
        ["Open Drafting"],
    )
    assert (game["can_edit"], game["can_link"], game["can_undo_link"]) == (False, False, False)
    assert list_game_names(ana, search="azulejos") == ["Azul"]
    assert list_game_names(erik, list="collection") == ["Azul"]
    [found] = ana.get("/api/bgg/games", params={"search": "azul"}).json()["games"]
    assert found["game_id"] == game["id"]
    assert database_session.scalars(select(BggPendingLink)).all() == []


def test_a_similar_game_added_by_hand_is_asked_about(
    ana: Member, erik: Member, bgg: FakeBggClient
) -> None:
    asul = add_by_hand(ana, "Asul", minimum_players=3)

    question = add_from_bgg(erik)
    assert question["game"] is None
    assert [game["name"] for game in question["similar_games"]] == ["Asul"]
    assert list_game_names(erik, list="collection") == []

    completed = add_from_bgg(erik, same_game_id=asul)["game"]
    assert (completed["id"], completed["name"], completed["minimum_players"]) == (asul, "Azul", 2)
    assert list_game_names(ana, list="collection") == ["Azul"]
    assert list_game_names(ana, search="asul") == ["Azul"]
    # Whoever added it finds out, and can undo it.
    confirmations = ana.get("/api/bgg/confirmations").json()
    assert [linked["game"]["id"] for linked in confirmations["linked_games"]] == [asul]
    assert erik.get("/api/bgg/confirmations").json()["linked_games"] == []


def test_saying_that_it_is_another_game_creates_it(ana: Member, bgg: FakeBggClient) -> None:
    add_by_hand(ana, "Asul")

    game = add_from_bgg(ana, is_different_confirmed=True)["game"]

    assert game["name"] == "Azul"
    assert list_game_names(ana, list="collection") == ["Asul", "Azul"]


def test_only_a_possible_copy_can_be_linked_by_others(
    ana: Member, erik: Member, bgg: FakeBggClient
) -> None:
    scythe = add_by_hand(ana, "Scythe")

    response = erik.post(
        "/api/bgg/games",
        json={"bgg_id": AZUL_ID, "searched_name": "Scythe", "same_game_id": scythe},
    )

    assert response.status_code == status.HTTP_409_CONFLICT
    assert ana.get(f"/api/games/{scythe}").json()["bgg_id"] is None


def test_undoing_a_link_recovers_what_was_written(
    ana: Member, erik: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    azul = add_by_hand(ana, "azul", minimum_players=1, year_published=1999)
    path = f"/api/games/{azul}/bgg-link"
    assert erik.put(path, json={"bgg_id": AZUL_ID}).status_code == status.HTTP_403_FORBIDDEN

    linked = ana.put(path, json={"bgg_id": AZUL_ID}).json()
    assert (linked["name"], linked["minimum_players"], linked["can_undo_link"]) == ("Azul", 2, True)
    assert ana.get("/api/bgg/confirmations").json()["linked_games"] == []
    edition = {"name": "Otro", "default_match_mode": "competitive"}
    assert ana.put(f"/api/games/{azul}", json=edition).status_code == status.HTTP_409_CONFLICT
    assert erik.delete(path).status_code == status.HTTP_403_FORBIDDEN

    undone = ana.delete(path).json()
    assert (undone["name"], undone["minimum_players"], undone["year_published"]) == (
        "azul",
        1,
        1999,
    )
    assert (undone["bgg_id"], undone["thumbnail_url"], undone["mechanics"]) == (None, None, [])
    names = select(GameName.name).where(GameName.game_id == azul)
    assert database_session.scalars(names).all() == ["azul"]
    assert ana.delete(path).status_code == status.HTTP_409_CONFLICT
    assert run_daily_task(database_session, bgg).linked == 0


def test_linking_with_a_game_of_the_catalog_joins_both(
    ana: Member, erik: Member, bgg: FakeBggClient
) -> None:
    asul = add_by_hand(ana, "Asul")
    azul = add_from_bgg(erik, is_different_confirmed=True)["game"]["id"]

    final_game = ana.put(f"/api/games/{asul}/bgg-link", json={"bgg_id": AZUL_ID}).json()

    assert final_game["id"] == azul
    assert ana.get(f"/api/games/{asul}").status_code == status.HTTP_404_NOT_FOUND
    assert list_game_names(ana, list="collection") == ["Azul"]


def test_a_translated_title_is_kept(ana: Member, bgg: FakeBggClient) -> None:
    game_id = add_by_hand(ana, "AZULEJOS")

    linked = ana.put(f"/api/games/{game_id}/bgg-link", json={"bgg_id": AZUL_ID}).json()

    assert linked["name"] == "Azulejos"
    assert list_game_names(ana, search="azul") == ["Azulejos"]


def test_expansions_are_linked_in_any_order(ana: Member, bgg: FakeBggClient) -> None:
    bgg.games[2] = build_bgg_game(2, "Crystal", is_expansion=True, base_game_bgg_ids=(AZUL_ID,))
    add_from_bgg(ana, name="Crystal", bgg_id=2)

    game = add_from_bgg(ana)["game"]

    assert [expansion["name"] for expansion in game["expansions"]] == ["Crystal"]


def test_daily_task_links_the_only_identical_game(
    ana: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    azul, poker_2 = add_by_hand(ana, "azul"), add_by_hand(ana, "Poker 2")
    bgg.games[3] = build_bgg_game(3, "Poker")

    report = run_daily_task(database_session, bgg)
    repeated_report = run_daily_task(database_session, bgg)

    assert (report.linked, report.asked, report.not_found) == (1, 0, 1)
    assert repeated_report == PendingLinksReport()
    assert ana.get(f"/api/games/{azul}").json()["bgg_id"] == AZUL_ID
    assert ana.get(f"/api/games/{poker_2}").json()["bgg_id"] is None
    ana.post(f"/api/games/{azul}/bgg-link/acceptance")
    assert ana.get("/api/bgg/confirmations").json() == {"questions": [], "linked_games": []}


def test_daily_task_asks_when_it_is_not_sure(
    ana: Member, erik: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    poker = add_by_hand(ana, "Poker")
    too_many_players = add_by_hand(ana, "Azul", minimum_players=8)
    bgg.games[3] = build_bgg_game(3, "Poker", year_published=2015)
    bgg.games[4] = build_bgg_game(4, "Poker", year_published=1998)

    assert run_daily_task(database_session, bgg).asked == 2  # noqa: PLR2004

    questions = ana.get("/api/bgg/confirmations").json()["questions"]
    assert {
        question["game"]["id"]: [candidate["bgg_id"] for candidate in question["candidates"]]
        for question in questions
    } == {poker: [4, 3], too_many_players: [AZUL_ID]}
    assert erik.get("/api/bgg/confirmations").json()["questions"] == []
    dismissal = f"/api/games/{poker}/bgg-link/dismissal"
    assert erik.post(dismissal).status_code == status.HTTP_403_FORBIDDEN
    assert ana.post(dismissal).status_code == status.HTTP_204_NO_CONTENT
    ana.put(f"/api/games/{too_many_players}/bgg-link", json={"bgg_id": AZUL_ID})
    assert ana.get("/api/bgg/confirmations").json()["questions"] == []
    assert database_session.scalars(select(BggCandidate)).all() == []
    assert run_daily_task(database_session, bgg) == PendingLinksReport()


def test_daily_task_uses_the_year_when_the_name_repeats(
    ana: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    decrypto = add_by_hand(ana, "Decrypto", year_published=2018)
    bgg.games[3] = build_bgg_game(3, "Decrypto", year_published=1974)
    bgg.games[4] = build_bgg_game(4, "Decrypto", year_published=2018)

    assert run_daily_task(database_session, bgg).linked == 1
    assert ana.get(f"/api/games/{decrypto}").json()["bgg_id"] == bgg.games[4].bgg_id


def test_search_shows_covers_and_works_without_them(
    ana: Member, bgg: FakeBggClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    bgg.games[3] = build_bgg_game(3, "Azul Duel")

    def read_covers() -> list[tuple[str, str | None]]:
        results = ana.get("/api/bgg/games", params={"search": "azul"}).json()["games"]
        return [(result["name"], result["thumbnail_url"]) for result in results]

    assert read_covers() == [("Azul", AZUL.thumbnail_url), ("Azul Duel", None)]

    def fail(_bgg_ids: object) -> list[BggGame]:
        raise BggUnavailableError

    monkeypatch.setattr(bgg, "get_games", fail)
    assert read_covers() == [("Azul", None), ("Azul Duel", None)]


def test_search_is_split_in_pages(ana: Member, bgg: FakeBggClient) -> None:
    bgg.games |= {
        bgg_id: build_bgg_game(bgg_id, f"Azul {bgg_id}")
        for bgg_id in range(10, 10 + BGG_GAMES_PER_PAGE)
    }

    def read_page(**parameters: str | int) -> tuple[list[str], int]:
        page = ana.get("/api/bgg/games", params={"search": "azul", **parameters}).json()
        return [game["name"] for game in page["games"]], page["page_count"]

    first_names, page_count = read_page()
    assert (first_names[0], len(first_names), page_count) == ("Azul", BGG_GAMES_PER_PAGE, 2)
    last_names, _ = read_page(page=2)
    assert len(last_names) == 1
    assert len({*first_names, *last_names}) == BGG_GAMES_PER_PAGE + 1
    assert read_page(page=3) == ([], 2)

    # A page that is exactly full does not announce an empty one.
    del bgg.games[10]
    assert read_page()[1] == 1
    assert read_page(search="nada") == ([], 0)
    for wrong_page in (0, "x"):
        response = ana.get("/api/bgg/games", params={"search": "azul", "page": wrong_page})
        assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


def test_cover_appears_wherever_the_game_is_named(ana: Member, bgg: FakeBggClient) -> None:
    azul = add_from_bgg(ana)["game"]["id"]
    homemade = add_by_hand(ana, "Casero")
    unplayed = ana.get("/api/statistics").json()["unplayed_games"]
    for game_id in (azul, homemade):
        ana.put(f"/api/games/{game_id}/review", json={"rating": 8})
        save_match(ana, game_id, build_side(ana.player_id, is_winner=True))

    covers = {azul: AZUL.thumbnail_url, homemade: None}
    matches = ana.get("/api/matches").json()["matches"]
    ranking = ana.get("/api/rankings/personal").json()
    played = ana.get("/api/statistics").json()["most_played_games"]

    assert {game["id"]: game["thumbnail_url"] for game in unplayed} == covers
    for items in (matches, ranking, played):
        assert {item["game"]["id"]: item["game"]["thumbnail_url"] for item in items} == covers


def test_daily_task_asks_when_the_game_is_already_in_the_catalog(
    ana: Member, erik: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    add_from_bgg(erik)
    [copy] = insert_games(database_session, "Azul", created_by_user_id=ana.user_id)
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, copy)
    database_session.add(BggPendingLink(game_id=copy))
    database_session.commit()

    assert run_daily_task(database_session, bgg).asked == 1
    assert database_session.get(Game, copy) is not None


def test_daily_task_tries_again_later_and_then_stops(
    ana: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    add_by_hand(ana, "Juego casero")
    attempts = []
    for days_later in (0, 6, 8, 29, 31, 31, 400):
        database_session.execute(
            update(BggPendingLink).values(
                last_attempt_at=get_current_time() - timedelta(days=days_later)
            )
        )
        attempts.append(run_daily_task(database_session, bgg).not_found)

    assert attempts == [1, 0, 1, 0, 1, 1, 0]


def test_daily_task_stops_when_bgg_fails_or_time_runs_out(
    ana: Member, bgg: FakeBggClient, database_session: Session
) -> None:
    add_by_hand(ana, "Azul")
    bgg.is_failing = True

    report = run_daily_task(database_session, bgg)

    assert (report.is_bgg_available, bgg.request_count) == (False, 1)
    pending_link = database_session.scalars(select(BggPendingLink)).one()
    assert (pending_link.status, pending_link.attempt_count) == (BggLinkStatus.PENDING, 0)
    bgg.is_failing = False
    assert run_daily_task(database_session, bgg, elapsed_seconds=1000).linked == 0
    assert run_daily_task(database_session, bgg).linked == 1


def test_without_bgg_games_are_still_added_by_hand(ana: Member, bgg: FakeBggClient) -> None:
    bgg.is_failing = True
    for request in (
        ana.get("/api/bgg/games", params={"search": "azul"}),
        ana.post("/api/bgg/games", json={"bgg_id": AZUL_ID, "searched_name": "Azul"}),
    ):
        assert request.status_code == status.HTTP_503_SERVICE_UNAVAILABLE

    assert add_by_hand(ana, "Azul")


def test_unknown_game_of_bgg(ana: Member, bgg: FakeBggClient) -> None:
    response = ana.post("/api/bgg/games", json={"bgg_id": 999, "searched_name": "Nada"})

    assert response.status_code == status.HTTP_404_NOT_FOUND


def test_scheduled_task_needs_its_secret(
    application: FastAPI, api_client: TestClient, bgg: FakeBggClient
) -> None:
    path = "/api/scheduled-tasks/bgg-links"
    settings = get_settings()
    for secret, header, expected_status in (
        (None, "Bearer ", status.HTTP_403_FORBIDDEN),
        ("a-secret", "", status.HTTP_403_FORBIDDEN),
        ("a-secret", "Bearer another", status.HTTP_403_FORBIDDEN),
        ("a-secret", "Bearer a-secret", status.HTTP_200_OK),
    ):
        configured_settings = settings.model_validate(
            {**settings.model_dump(), "cron_secret": secret}
        )
        application.dependency_overrides[get_settings] = lambda value=configured_settings: value
        response = api_client.get(path, headers={"Authorization": header})
        assert response.status_code == expected_status


def test_bgg_needs_a_session(api_client: TestClient, bgg: FakeBggClient) -> None:
    for path in ("/api/bgg/games?search=azul", "/api/bgg/confirmations"):
        assert api_client.get(path).status_code == status.HTTP_401_UNAUTHORIZED
    assert api_client.get("/api/bgg/availability").json() == {"is_available": True}
