from typing import Any

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.enums import GameList
from app.models.review import Review
from tests.conftest import Member, MemberFactory
from tests.integration.helpers import insert_games, insert_group, insert_list_entries


@pytest.fixture
def azul(ana: Member, database_session: Session) -> int:
    """A game that Ana owns."""
    [game_id] = insert_games(database_session, "Azul")
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, game_id)
    return game_id


def insert_reviews(
    database_session: Session, game_id: int, ratings_by_user: dict[int, int]
) -> None:
    database_session.add_all(
        [
            Review(user_id=user_id, game_id=game_id, rating=rating)
            for user_id, rating in ratings_by_user.items()
        ]
    )
    database_session.commit()


def read_ranking(member: Member, scope: str) -> list[tuple[int, str]]:
    response = member.get(f"/api/rankings/{scope}")
    assert response.status_code == status.HTTP_200_OK, response.text
    return [(ranked["position"], ranked["game"]["name"]) for ranked in response.json()]


def test_reviewing_again_changes_the_review(ana: Member, erik: Member, azul: int) -> None:
    path = f"/api/games/{azul}"
    ana.put(f"{path}/review", json={"rating": 6, "comment": "  Bonito  "})
    ana.put(f"{path}/review", json={"rating": 9, "comment": "   "})

    own_view = ana.get(f"{path}/reviews").json()
    other_view = erik.get(f"{path}/reviews")

    assert own_view["own_review"] == {"rating": 9, "comment": None}
    assert (own_view["average_rating"], own_view["review_count"]) == (9, 1)
    assert own_view["reviews"] == []
    assert [review["username"] for review in other_view.json()["reviews"]] == ["ana"]
    assert other_view.json()["can_review"] is False
    assert "@" not in other_view.text


@pytest.mark.parametrize("rating", [0, 11, 7.5, None])
def test_rating_goes_from_one_to_ten(ana: Member, azul: int, rating: Any) -> None:
    response = ana.put(f"/api/games/{azul}/review", json={"rating": rating})

    assert list(response.json()["field_errors"]) == ["rating"]


def test_comment_has_a_limit(ana: Member, azul: int) -> None:
    path = f"/api/games/{azul}/review"

    assert ana.put(path, json={"rating": 1, "comment": "a" * 2000}).is_success
    too_long = ana.put(path, json={"rating": 10, "comment": "a" * 2001})

    assert list(too_long.json()["field_errors"]) == ["comment"]


def test_only_owned_games_are_reviewed_but_the_review_stays(
    ana: Member, erik: Member, azul: int
) -> None:
    path = f"/api/games/{azul}/review"
    assert erik.put(path, json={"rating": 5}).status_code == status.HTTP_403_FORBIDDEN
    ana.put(path, json={"rating": 5})

    ana.delete(f"/api/games/{azul}/lists/collection")

    assert ana.put(path, json={"rating": 6}).status_code == status.HTTP_204_NO_CONTENT
    reviews = ana.get(f"/api/games/{azul}/reviews").json()
    assert (reviews["own_review"]["rating"], reviews["can_review"]) == (6, True)
    for _attempt in range(2):
        assert ana.delete(path).status_code == status.HTTP_204_NO_CONTENT
    reviews = ana.get(f"/api/games/{azul}/reviews").json()
    assert (reviews["average_rating"], reviews["can_review"]) == (None, False)


def test_unknown_game_and_missing_session(ana: Member, api_client: TestClient) -> None:
    assert ana.get("/api/games/999999/reviews").status_code == status.HTTP_404_NOT_FOUND
    response = ana.put("/api/games/999999/review", json={"rating": 5})
    assert response.status_code == status.HTTP_404_NOT_FOUND
    for path in ("/api/games/1/reviews", "/api/rankings/global", "/api/rankings/personal"):
        assert api_client.get(path).status_code == status.HTTP_401_UNAUTHORIZED


def test_a_single_ten_does_not_lead_the_global_ranking(
    ana: Member, create_member: MemberFactory, database_session: Session
) -> None:
    others = [create_member(f"person{number}").user_id for number in range(5)]
    loved, single_ten, disliked = insert_games(database_session, "Loved", "Single ten", "Disliked")
    insert_reviews(database_session, loved, dict.fromkeys(others, 9))
    insert_reviews(database_session, single_ten, {ana.user_id: 10})
    insert_reviews(database_session, disliked, dict.fromkeys(others, 3))

    assert read_ranking(ana, "global") == [(1, "Loved"), (2, "Single ten"), (3, "Disliked")]
    assert read_ranking(ana, "personal") == [(1, "Single ten")]


def test_games_with_the_same_rating_share_the_position(
    ana: Member, database_session: Session
) -> None:
    first, second, third = insert_games(database_session, "Azul", "Brass", "Catan")
    for game_id, rating in ((second, 8), (first, 8), (third, 2)):
        insert_reviews(database_session, game_id, {ana.user_id: rating})

    assert read_ranking(ana, "personal") == [(1, "Azul"), (1, "Brass"), (3, "Catan")]


def test_group_ranking_only_uses_its_members(
    ana: Member, erik: Member, create_member: MemberFactory, database_session: Session
) -> None:
    outsider = create_member("eva")
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    azul, brass = insert_games(database_session, "Azul", "Brass")
    insert_reviews(database_session, azul, {ana.user_id: 6, outsider.user_id: 10})
    insert_reviews(database_session, brass, {ana.user_id: 6, erik.user_id: 8})

    assert read_ranking(ana, f"groups/{group_id}") == [(1, "Brass"), (2, "Azul")]
    response = outsider.get(f"/api/rankings/groups/{group_id}")
    assert response.status_code == status.HTTP_404_NOT_FOUND


def test_rankings_without_reviews_are_empty(ana: Member) -> None:
    assert read_ranking(ana, "global") == read_ranking(ana, "personal") == []
