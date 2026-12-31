from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field, ValidationInfo, field_validator

from app.core.enums import GameList, MatchMode
from app.models.game import MAXIMUM_GAME_NAME_LENGTH

EARLIEST_YEAR = -5000
LATEST_YEAR = 2100
MAXIMUM_PLAYERS = 999
MAXIMUM_PLAYING_MINUTES = 6000
MAXIMUM_SEARCH_LENGTH = 100
MAXIMUM_ID = 2**63 - 1


def validate_game_name(name: str) -> str:
    """Repeated spaces are never on purpose, so they are saved as one."""
    clean_name = " ".join(name.split())
    if not clean_name:
        raise ValueError("Escribe el nombre del juego.")
    if len(clean_name) > MAXIMUM_GAME_NAME_LENGTH:
        raise ValueError("El nombre es demasiado largo.")
    if not any(character.isalnum() for character in clean_name):
        raise ValueError("El nombre necesita al menos una letra o un número.")
    return clean_name


GameNameText = Annotated[str, AfterValidator(validate_game_name)]
PlayerCount = Annotated[int, Field(ge=1, le=MAXIMUM_PLAYERS)]
PlayingMinutes = Annotated[int, Field(ge=1, le=MAXIMUM_PLAYING_MINUTES)]


class GameReference(BaseModel):
    """What is needed to name a game and show its cover."""

    id: int
    name: str
    thumbnail_url: str | None


class GameSummary(BaseModel):
    id: int
    name: str
    year_published: int | None
    minimum_players: int | None
    maximum_players: int | None
    minimum_playing_minutes: int | None
    maximum_playing_minutes: int | None
    default_match_mode: MatchMode
    thumbnail_url: str | None
    is_expansion: bool
    is_in_collection: bool
    is_favorite: bool
    is_in_wishlist: bool


class GamePage(BaseModel):
    games: list[GameSummary]
    has_more: bool


class GameDetails(GameSummary):
    base_games: list[GameSummary]
    expansions: list[GameSummary]
    can_edit: bool
    can_link: bool
    """Whether this person can look for the game in BGG to complete it."""
    can_undo_link: bool
    bgg_id: int | None
    description: str | None
    minimum_age: int | None
    complexity_weight: float | None
    bgg_average_rating: float | None
    cover_image_url: str | None
    mechanics: list[str]


class GameNameMatches(BaseModel):
    identical: GameSummary | None
    similar: list[GameSummary]


class GameForm(BaseModel):
    name: GameNameText
    year_published: Annotated[int, Field(ge=EARLIEST_YEAR, le=LATEST_YEAR)] | None = None
    minimum_players: PlayerCount | None = None
    maximum_players: PlayerCount | None = None
    minimum_playing_minutes: PlayingMinutes | None = None
    maximum_playing_minutes: PlayingMinutes | None = None
    default_match_mode: MatchMode
    base_game_id: Annotated[int, Field(ge=1, le=MAXIMUM_ID)] | None = None

    @field_validator("maximum_players", "maximum_playing_minutes")
    @classmethod
    def check_range_order(cls, maximum: int | None, info: ValidationInfo) -> int | None:
        assert info.field_name is not None
        minimum = info.data.get(info.field_name.replace("maximum", "minimum"))
        if minimum is not None and maximum is not None and maximum < minimum:
            raise ValueError("El máximo no puede ser menor que el mínimo.")
        return maximum


class NewGameForm(GameForm):
    is_different_confirmed: bool = False
    """The person already saw the similar games and said it is none of them."""
    game_list: GameList | None = None
    """The list where the game goes, whether it is new or already existed."""


class ConfirmedNameForm(BaseModel):
    name: GameNameText
    is_correct_name: bool
    """True renames the game. False only remembers the name, to find the game with it."""
