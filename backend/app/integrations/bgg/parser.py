from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from html import unescape
from xml.etree import ElementTree

from app.core.enums import MatchMode
from app.models.game import MAXIMUM_GAME_NAME_LENGTH, MAXIMUM_IMAGE_URL_LENGTH

EXPANSION_TYPE = "boardgameexpansion"
MECHANIC_LINK = "boardgamemechanic"
PRIMARY_NAME = "primary"
IMAGE_ADDRESS_START = "https://"
MAXIMUM_SMALL_NUMBER = 32_767
MODES_BY_MECHANIC = {
    "Cooperative Game": MatchMode.COOPERATIVE,
    "Team-Based Game": MatchMode.TEAM_BASED,
}


class BggResponseError(Exception):
    """The answer is not the XML that the documentation describes."""


@dataclass(frozen=True)
class BggSearchResult:
    bgg_id: int
    name: str
    """The one that matched the search, which can be a translation."""
    year_published: int | None
    is_expansion: bool


@dataclass(frozen=True)
class BggMechanic:
    bgg_id: int
    name: str


@dataclass(frozen=True)
class BggGame:
    bgg_id: int
    name: str
    alternative_names: tuple[str, ...]
    is_expansion: bool
    description: str | None
    year_published: int | None
    minimum_players: int | None
    maximum_players: int | None
    minimum_playing_minutes: int | None
    maximum_playing_minutes: int | None
    minimum_age: int | None
    complexity_weight: Decimal | None
    average_rating: Decimal | None
    cover_image_url: str | None
    thumbnail_url: str | None
    mechanics: tuple[BggMechanic, ...]
    base_game_bgg_ids: tuple[int, ...]
    expansion_bgg_ids: tuple[int, ...]

    @property
    def match_mode(self) -> MatchMode:
        for mechanic in self.mechanics:
            if mechanic.name in MODES_BY_MECHANIC:
                return MODES_BY_MECHANIC[mechanic.name]
        return MatchMode.COMPETITIVE


def read_items(content: bytes) -> list[ElementTree.Element]:
    try:
        return ElementTree.fromstring(content).findall("item")
    except ElementTree.ParseError as error:
        raise BggResponseError from error


def read_whole_number(element: ElementTree.Element, path: str) -> int | None:
    child = element.find(path)
    try:
        return int(child.get("value", "")) if child is not None else None
    except ValueError:
        return None


def read_positive_number(element: ElementTree.Element, path: str) -> int | None:
    """BGG writes 0 when it does not know something."""
    number = read_whole_number(element, path)
    return min(number, MAXIMUM_SMALL_NUMBER) if number is not None and number > 0 else None


def read_year(element: ElementTree.Element) -> int | None:
    """Ancient games have negative years, and 0 means that it is unknown."""
    year = read_whole_number(element, "yearpublished")
    return year if year and abs(year) <= MAXIMUM_SMALL_NUMBER else None


def read_range(
    element: ElementTree.Element, minimum_path: str, maximum_path: str
) -> tuple[int | None, int | None]:
    """Some games have both numbers in the wrong order."""
    minimum = read_positive_number(element, minimum_path)
    maximum = read_positive_number(element, maximum_path)
    if minimum is not None and maximum is not None and minimum > maximum:
        return maximum, minimum
    return minimum, maximum


def read_score(element: ElementTree.Element, path: str) -> Decimal | None:
    child = element.find(path)
    try:
        score = Decimal(child.get("value", "")) if child is not None else Decimal(0)
    except InvalidOperation:
        return None
    return round(score, 2) if score.is_finite() and score > 0 else None


def read_image_url(element: ElementTree.Element, path: str) -> str | None:
    address = (element.findtext(path) or "").strip()
    is_usable = address.startswith(IMAGE_ADDRESS_START) and len(address) <= MAXIMUM_IMAGE_URL_LENGTH
    return address if is_usable else None


def read_id(element: ElementTree.Element) -> int:
    try:
        return int(element.get("id", ""))
    except ValueError as error:
        raise BggResponseError from error


def shorten_name(name: str) -> str:
    return " ".join(name.split())[:MAXIMUM_GAME_NAME_LENGTH]


def parse_search_results(content: bytes) -> list[BggSearchResult]:
    """A game appears once, even if it matches as a game and as an expansion."""
    results: dict[int, BggSearchResult] = {}
    for item in read_items(content):
        name = item.find("name")
        if name is None or not name.get("value", "").strip():
            continue
        bgg_id = read_id(item)
        is_expansion = item.get("type") == EXPANSION_TYPE
        known_result = results.get(bgg_id)
        results[bgg_id] = BggSearchResult(
            bgg_id=bgg_id,
            name=shorten_name(name.get("value", "")),
            year_published=read_year(item),
            is_expansion=is_expansion or (known_result is not None and known_result.is_expansion),
        )
    return list(results.values())


def parse_games(content: bytes) -> list[BggGame]:
    games = []
    for item in read_items(content):
        names = [
            (name.get("type"), shorten_name(name.get("value", ""))) for name in item.findall("name")
        ]
        primary_name = next((text for kind, text in names if kind == PRIMARY_NAME and text), None)
        if primary_name is None:
            continue
        is_expansion = item.get("type") == EXPANSION_TYPE
        links = item.findall("link")
        minimum_players, maximum_players = read_range(item, "minplayers", "maxplayers")
        minimum_minutes, maximum_minutes = read_range(item, "minplaytime", "maxplaytime")
        games.append(
            BggGame(
                bgg_id=read_id(item),
                name=primary_name,
                alternative_names=tuple(
                    dict.fromkeys(text for kind, text in names if kind != PRIMARY_NAME and text)
                ),
                is_expansion=is_expansion,
                # Entities such as "&#10;" come written twice.
                description=unescape(item.findtext("description") or "").strip() or None,
                year_published=read_year(item),
                minimum_players=minimum_players,
                maximum_players=maximum_players,
                minimum_playing_minutes=minimum_minutes,
                maximum_playing_minutes=maximum_minutes,
                minimum_age=read_positive_number(item, "minage"),
                complexity_weight=read_score(item, "statistics/ratings/averageweight"),
                average_rating=read_score(item, "statistics/ratings/average"),
                cover_image_url=read_image_url(item, "image"),
                thumbnail_url=read_image_url(item, "thumbnail"),
                mechanics=tuple(
                    BggMechanic(read_id(link), link.get("value", ""))
                    for link in links
                    if link.get("type") == MECHANIC_LINK
                ),
                # In an expansion, "inbound" marks the games it expands.
                base_game_bgg_ids=tuple(
                    read_id(link)
                    for link in links
                    if link.get("type") == EXPANSION_TYPE and link.get("inbound") == "true"
                ),
                expansion_bgg_ids=tuple(
                    read_id(link)
                    for link in links
                    if link.get("type") == EXPANSION_TYPE and link.get("inbound") != "true"
                ),
            )
        )
    return games
