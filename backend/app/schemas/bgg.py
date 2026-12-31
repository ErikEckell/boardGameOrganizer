from typing import Annotated

from pydantic import BaseModel, Field

from app.core.enums import GameList
from app.schemas.game import GameDetails, GameNameText, GameSummary
from app.schemas.match import NamedItem

MAXIMUM_BGG_ID = 2**31 - 1

BggId = Annotated[int, Field(ge=1, le=MAXIMUM_BGG_ID)]


class BggAvailability(BaseModel):
    is_available: bool


class BggSearchItem(BaseModel):
    bgg_id: int
    name: str
    year_published: int | None
    is_expansion: bool
    thumbnail_url: str | None
    game_id: int | None
    """The game of the catalog, if someone already added it."""


class BggSearchPage(BaseModel):
    games: list[BggSearchItem]
    page_count: int


class NewBggGameForm(BaseModel):
    bgg_id: BggId
    searched_name: GameNameText
    """The name that the search showed, which can be a translation."""
    game_list: GameList | None = None
    same_game_id: Annotated[int, Field(ge=1)] | None = None
    """A game added by hand that the person says is this one."""
    is_different_confirmed: bool = False
    """The person already saw the similar games and said it is none of them."""


class BggAddition(BaseModel):
    game: GameDetails | None
    """Empty when the person has to say first whether it is one of the similar games."""
    similar_games: list[GameSummary]


class BggLinkForm(BaseModel):
    bgg_id: BggId


class BggCandidateSummary(BaseModel):
    bgg_id: int
    name: str
    year_published: int | None
    thumbnail_url: str | None


class BggQuestion(BaseModel):
    game: NamedItem
    candidates: list[BggCandidateSummary]


class BggLinkedGame(BaseModel):
    game: NamedItem
    year_published: int | None
    thumbnail_url: str | None


class BggConfirmations(BaseModel):
    questions: list[BggQuestion]
    linked_games: list[BggLinkedGame]
    """Linked automatically, and the person who added them does not know it yet."""


class PendingLinksReport(BaseModel):
    linked: int = 0
    asked: int = 0
    not_found: int = 0
    is_bgg_available: bool = True
