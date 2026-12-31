"""Reads the XML API of BoardGameGeek. Only the server uses it, so nobody else sees the token."""

import urllib.error
import urllib.request
from collections.abc import Collection
from http import HTTPStatus
from http.client import HTTPMessage, HTTPResponse
from typing import IO, Protocol
from urllib.parse import urlencode

from app.core.config import Settings
from app.integrations.bgg.parser import (
    BggGame,
    BggResponseError,
    BggSearchResult,
    parse_games,
    parse_search_results,
)

# Without "www", because the redirection would lose the token.
API_URL = "https://boardgamegeek.com/xmlapi2"
TIMEOUT_SECONDS = 10
MAXIMUM_RESPONSE_BYTES = 10_000_000
GAME_TYPES = "boardgame,boardgameexpansion"
MAXIMUM_GAMES_PER_REQUEST = 20


class BggUnavailableError(Exception):
    """BGG did not answer, or answered something that cannot be used."""


class BggClient(Protocol):
    def search(self, name: str) -> list[BggSearchResult]: ...

    def get_games(self, bgg_ids: Collection[int]) -> list[BggGame]: ...


class RejectRedirections(urllib.request.HTTPRedirectHandler):
    """Following one would send the token to another address."""

    def redirect_request(
        self,
        _request: urllib.request.Request,
        _file: IO[bytes],
        _code: int,
        _message: str,
        _headers: HTTPMessage,
        _new_url: str,
    ) -> None:
        return None


class XmlBggClient:
    def __init__(self, token: str) -> None:
        self._token = token
        self._opener = urllib.request.build_opener(RejectRedirections)

    def _request(self, path: str, parameters: dict[str, str]) -> bytes:
        request = urllib.request.Request(
            f"{API_URL}/{path}?{urlencode(parameters)}",
            headers={"Authorization": f"Bearer {self._token}"},
        )
        try:
            response: HTTPResponse
            with self._opener.open(request, timeout=TIMEOUT_SECONDS) as response:
                if response.status != HTTPStatus.OK:
                    raise BggUnavailableError(f"status {response.status}")
                content: bytes = response.read(MAXIMUM_RESPONSE_BYTES + 1)
        except (urllib.error.URLError, OSError) as error:
            raise BggUnavailableError(type(error).__name__) from error
        if len(content) > MAXIMUM_RESPONSE_BYTES:
            raise BggUnavailableError("answer too long")
        return content

    def search(self, name: str) -> list[BggSearchResult]:
        content = self._request("search", {"query": name, "type": GAME_TYPES})
        try:
            return parse_search_results(content)
        except BggResponseError as error:
            raise BggUnavailableError("unreadable answer") from error

    def get_games(self, bgg_ids: Collection[int]) -> list[BggGame]:
        """BGG accepts a limited number of games at once, and nobody needs more here."""
        if not bgg_ids:
            return []
        requested_ids = list(bgg_ids)[:MAXIMUM_GAMES_PER_REQUEST]
        content = self._request("thing", {"id": ",".join(map(str, requested_ids)), "stats": "1"})
        try:
            return parse_games(content)
        except BggResponseError as error:
            raise BggUnavailableError("unreadable answer") from error


def build_bgg_client(settings: Settings) -> BggClient | None:
    """Without a token the app still works, but games are only added by hand."""
    if settings.bgg_api_token is None or not settings.bgg_api_token.get_secret_value().strip():
        return None
    return XmlBggClient(settings.bgg_api_token.get_secret_value().strip())
