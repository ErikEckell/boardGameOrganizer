from collections.abc import Collection
from typing import Any

from app.integrations.bgg.client import BggUnavailableError
from app.integrations.bgg.parser import BggGame, BggSearchResult


def build_bgg_game(bgg_id: int, name: str, **changes: Any) -> BggGame:
    values: dict[str, Any] = {
        "bgg_id": bgg_id,
        "name": name,
        "alternative_names": (),
        "is_expansion": False,
        "description": None,
        "year_published": None,
        "minimum_players": None,
        "maximum_players": None,
        "minimum_playing_minutes": None,
        "maximum_playing_minutes": None,
        "minimum_age": None,
        "complexity_weight": None,
        "average_rating": None,
        "cover_image_url": None,
        "thumbnail_url": None,
        "mechanics": (),
        "base_game_bgg_ids": (),
        "expansion_bgg_ids": (),
        **changes,
    }
    return BggGame(**values)


class FakeBggClient:
    """Answers from memory. As in BGG, a search finds any name that contains the text."""

    def __init__(self, *games: BggGame) -> None:
        self.games = {game.bgg_id: game for game in games}
        self.is_failing = False
        self.request_count = 0

    def _count_request(self) -> None:
        self.request_count += 1
        if self.is_failing:
            raise BggUnavailableError

    def search(self, name: str) -> list[BggSearchResult]:
        self._count_request()
        results = []
        for game in self.games.values():
            names = (game.name, *game.alternative_names)
            found_name = next((text for text in names if name.lower() in text.lower()), None)
            if found_name is not None:
                results.append(
                    BggSearchResult(game.bgg_id, found_name, game.year_published, game.is_expansion)
                )
        return results

    def get_games(self, bgg_ids: Collection[int]) -> list[BggGame]:
        if not bgg_ids:
            return []
        self._count_request()
        return [self.games[bgg_id] for bgg_id in bgg_ids if bgg_id in self.games]
