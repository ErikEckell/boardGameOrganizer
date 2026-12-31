from datetime import timedelta
from typing import Any

from fastapi import status
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import GameList, GameNameKind, GroupRole, MatchMode
from app.models.game import Game, GameName
from app.models.game_lists import GAME_LIST_MODELS
from app.models.group import Group, GroupMember

VALID_PASSWORD = "correct-horse"


def register(client: TestClient, username: str = "erik", **changes: str) -> Response:
    form = {
        "username": username,
        "email": f"{username.lower()}@example.com",
        "password": VALID_PASSWORD,
        **changes,
    }
    return client.post("/api/auth/register", json=form)


def log_in(client: TestClient, email: str, password: str = VALID_PASSWORD) -> Response:
    return client.post("/api/auth/login", json={"email": email, "password": password})


def add_game(client: TestClient, name: str, **changes: Any) -> Response:
    form = {"name": name, "default_match_mode": "competitive", **changes}
    return client.post("/api/games", json=form)


def insert_games(database_session: Session, *names: str, **values: Any) -> list[int]:
    """Prepares existing games with two queries, however many there are."""
    games = [
        Game(
            **{"default_match_mode": MatchMode.COMPETITIVE, **values},
            names=[GameName(name=name, kind=GameNameKind.PRIMARY)],
        )
        for name in names
    ]
    database_session.add_all(games)
    database_session.commit()
    return [game.id for game in games]


def list_game_names(client: TestClient, **filters: str | int) -> list[str]:
    response = client.get("/api/games", params=filters)
    assert response.status_code == status.HTTP_200_OK, response.text
    return [game["name"] for game in response.json()["games"]]


def insert_list_entries(
    database_session: Session, game_list: GameList, user_id: int, *game_ids: int
) -> None:
    model = GAME_LIST_MODELS[game_list]
    database_session.add_all([model(user_id=user_id, game_id=game_id) for game_id in game_ids])
    database_session.commit()


def insert_group(
    database_session: Session, owner_id: int, *member_ids: int, name: str = "Los jueves"
) -> int:
    """The members join in the given order."""
    group = Group(name=name)
    database_session.add(group)
    database_session.flush()
    first_joined_at = get_current_time()
    database_session.add_all(
        [
            GroupMember(
                group_id=group.id,
                user_id=user_id,
                role=GroupRole.OWNER if position == 0 else GroupRole.MEMBER,
                joined_at=first_joined_at + timedelta(seconds=position),
            )
            for position, user_id in enumerate([owner_id, *member_ids])
        ]
    )
    database_session.commit()
    return group.id
