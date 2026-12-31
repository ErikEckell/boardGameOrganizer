from typing import Any

from fastapi import status
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy.orm import Session

from app.core.enums import GameNameKind, MatchMode
from app.models.game import Game, GameName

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
