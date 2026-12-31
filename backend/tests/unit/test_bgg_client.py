from collections.abc import Iterator
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread

import pytest

from app.integrations.bgg import client as bgg_client
from app.integrations.bgg.client import BggUnavailableError, XmlBggClient

TOKEN = "secret-token"


@contextmanager
def run_local_server(status: int, body: bytes = b"") -> Iterator[list[tuple[str, str | None]]]:
    """Answers as BGG could, and keeps the address and the authorization of each request."""
    requests: list[tuple[str, str | None]] = []

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            requests.append((self.path, self.headers.get("Authorization")))
            self.send_response(status)
            self.send_header("Location", "/another-address")
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_arguments: object) -> None:
            """Keeps the test output clean."""

    with HTTPServer(("127.0.0.1", 0), Handler) as server, pytest.MonkeyPatch.context() as patch:
        patch.setattr(bgg_client, "API_URL", f"http://127.0.0.1:{server.server_port}")
        Thread(target=server.serve_forever, daemon=True).start()
        yield requests
        server.shutdown()


def test_the_token_travels_in_the_header() -> None:
    with run_local_server(200, b"<items></items>") as requests:
        assert XmlBggClient(TOKEN).search("Azul & más") == []

    [(path, authorization)] = requests
    assert path == "/search?query=Azul+%26+m%C3%A1s&type=boardgame%2Cboardgameexpansion"
    assert authorization == f"Bearer {TOKEN}"


@pytest.mark.parametrize("status", [202, 302, 401, 429, 500])
def test_any_other_answer_means_unavailable_and_is_not_followed(status: int) -> None:
    with (
        run_local_server(status, b"<items></items>") as requests,
        pytest.raises(BggUnavailableError) as error,
    ):
        XmlBggClient(TOKEN).get_games([1])

    assert len(requests) == 1
    assert TOKEN not in str(error.value)


def test_unreadable_answer_and_no_connection() -> None:
    with run_local_server(200, b"<html>"), pytest.raises(BggUnavailableError):
        XmlBggClient(TOKEN).search("Azul")
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(bgg_client, "API_URL", "http://127.0.0.1:1")
        with pytest.raises(BggUnavailableError):
            XmlBggClient(TOKEN).search("Azul")


def test_nothing_is_asked_without_games() -> None:
    assert XmlBggClient(TOKEN).get_games([]) == []
