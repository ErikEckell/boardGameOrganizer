from fastapi import status
from fastapi.testclient import TestClient
from httpx2 import Response

VALID_PASSWORD = "correct-horse"


def register(client: TestClient, username: str = "erik", **changes: str) -> Response:
    form = {
        "username": username,
        "email": f"{username.lower()}@example.com",
        "password": VALID_PASSWORD,
        **changes,
    }
    return client.post("/api/auth/register", json=form)


def register_successfully(client: TestClient, username: str) -> int:
    response = register(client, username)
    assert response.status_code == status.HTTP_201_CREATED, response.text
    user_id = response.json()["id"]
    assert isinstance(user_id, int)
    return user_id


def log_in(client: TestClient, email: str, password: str = VALID_PASSWORD) -> Response:
    return client.post("/api/auth/login", json={"email": email, "password": password})
