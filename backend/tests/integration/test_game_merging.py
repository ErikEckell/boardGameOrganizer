from datetime import timedelta

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import GameList
from app.core.errors import ConflictError, NotFoundError
from app.models.game import Game, GameExpansion
from app.models.game_lists import CollectionItem
from app.models.review import Review
from app.services.game_merging import merge_games
from tests.conftest import Member
from tests.integration.helpers import insert_games, insert_list_entries, list_game_names
from tests.integration.test_matches import build_side, save_match


def test_joining_games_keeps_everything_once(
    ana: Member, erik: Member, database_session: Session
) -> None:
    asul, azul, expansion = insert_games(database_session, "Asul", "Azul", "Azul Extra")
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, asul, azul)
    insert_list_entries(database_session, GameList.COLLECTION, erik.user_id, asul)
    insert_list_entries(database_session, GameList.FAVORITES, erik.user_id, asul)
    insert_list_entries(database_session, GameList.WISHLIST, erik.user_id, azul)
    database_session.add(GameExpansion(base_game_id=asul, expansion_game_id=expansion))
    now = get_current_time()
    yesterday = now - timedelta(days=1)
    database_session.add_all(
        [
            Review(user_id=ana.user_id, game_id=asul, rating=9, updated_at=now),
            Review(user_id=ana.user_id, game_id=azul, rating=2, updated_at=yesterday),
            Review(user_id=erik.user_id, game_id=asul, rating=3, updated_at=yesterday),
        ]
    )
    database_session.commit()
    match_id = save_match(ana, asul, build_side(ana.player_id)).json()["id"]

    merge_games(database_session, asul, azul)
    database_session.commit()

    assert set(database_session.scalars(select(Game.id))) == {azul, expansion}
    assert list_game_names(ana, list="collection") == ["Azul"]
    assert list_game_names(erik, list="collection") == ["Azul"]
    assert list_game_names(erik, list="favorites") == ["Azul"]
    assert list_game_names(erik, list="wishlist") == []
    assert list_game_names(ana, search="asul")[0] == "Azul"
    assert ana.get(f"/api/matches/{match_id}").json()["game"]["id"] == azul
    details = ana.get(f"/api/games/{azul}").json()
    assert [game["name"] for game in details["expansions"]] == ["Azul Extra"]
    ratings = {review.user_id: review.rating for review in database_session.scalars(select(Review))}
    assert ratings == {ana.user_id: 9, erik.user_id: 3}


def test_an_older_review_does_not_replace_the_recent_one(
    ana: Member, database_session: Session
) -> None:
    asul, azul = insert_games(database_session, "Asul", "Azul")
    now = get_current_time()
    database_session.add_all(
        [
            Review(user_id=ana.user_id, game_id=asul, rating=2, updated_at=now - timedelta(days=1)),
            Review(user_id=ana.user_id, game_id=azul, rating=9, updated_at=now),
        ]
    )
    database_session.commit()

    merge_games(database_session, asul, azul)

    assert database_session.scalars(select(Review.rating)).all() == [9]


def test_a_repeated_expansion_is_replaced_in_matches(
    ana: Member, database_session: Session
) -> None:
    azul, extra, repeated_extra = insert_games(database_session, "Azul", "Azul Extra", "Azul Xtra")
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, azul)
    database_session.add_all(
        [
            GameExpansion(base_game_id=azul, expansion_game_id=extra),
            GameExpansion(base_game_id=azul, expansion_game_id=repeated_extra),
        ]
    )
    database_session.commit()
    match_id = save_match(
        ana, azul, build_side(ana.player_id), expansion_game_ids=[extra, repeated_extra]
    ).json()["id"]

    merge_games(database_session, repeated_extra, extra)
    database_session.commit()

    match = ana.get(f"/api/matches/{match_id}").json()
    assert match["expansions"] == [{"id": extra, "name": "Azul Extra"}]


def test_a_game_joined_with_its_own_expansion_does_not_expand_itself(
    database_session: Session,
) -> None:
    azul, copy = insert_games(database_session, "Azul", "Azul copia")
    database_session.add(GameExpansion(base_game_id=azul, expansion_game_id=copy))
    database_session.commit()

    merge_games(database_session, copy, azul)

    assert database_session.scalars(select(GameExpansion.base_game_id)).all() == []


def test_impossible_joins_change_nothing(ana: Member, database_session: Session) -> None:
    [azul] = insert_games(database_session, "Azul")
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, azul)

    with pytest.raises(ConflictError):
        merge_games(database_session, azul, azul)
    with pytest.raises(NotFoundError):
        merge_games(database_session, azul, 999_999)

    assert database_session.scalars(select(CollectionItem.game_id)).all() == [azul]
