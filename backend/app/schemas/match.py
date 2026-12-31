from datetime import date, timedelta
from decimal import Decimal
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field

from app.core.clock import get_current_time
from app.core.enums import MatchMode
from app.models.match import MAXIMUM_NOTES_LENGTH, MAXIMUM_SIDE_NAME_LENGTH
from app.models.user import MAXIMUM_GUEST_NAME_LENGTH
from app.schemas.authentication import MAXIMUM_TOKEN_LENGTH
from app.schemas.game import MAXIMUM_ID, GameReference, PlayingMinutes

EARLIEST_MATCH_DATE = date(1900, 1, 1)
MAXIMUM_SIDES = 100
MAXIMUM_EXPANSIONS = 50
MAXIMUM_SCORE = Decimal(1_000_000)


def validate_match_date(played_on: date) -> date:
    """It can be tomorrow for the server, which uses the time of London, and today for them."""
    if played_on > get_current_time().date() + timedelta(days=1):
        raise ValueError("La fecha no puede ser futura.")
    if played_on < EARLIEST_MATCH_DATE:
        raise ValueError("Revisa el año.")
    return played_on


def validate_guest_name(name: str) -> str:
    clean_name = " ".join(name.split())
    if not clean_name:
        raise ValueError("Escribe el nombre de la persona.")
    if len(clean_name) > MAXIMUM_GUEST_NAME_LENGTH:
        raise ValueError(f"Usa {MAXIMUM_GUEST_NAME_LENGTH} caracteres como máximo.")
    return clean_name


def turn_blank_into_none(text: str | None) -> str | None:
    return (text or "").strip() or None


RowIdValue = Annotated[int, Field(ge=1, le=MAXIMUM_ID)]
Score = Annotated[Decimal, Field(ge=-MAXIMUM_SCORE, le=MAXIMUM_SCORE, decimal_places=2)]


class MatchSideForm(BaseModel):
    player_ids: Annotated[list[RowIdValue], Field(min_length=1, max_length=MAXIMUM_SIDES)]
    is_winner: bool
    score: Score | None = None
    name: Annotated[
        str | None, Field(max_length=MAXIMUM_SIDE_NAME_LENGTH), AfterValidator(turn_blank_into_none)
    ] = None


class MatchForm(BaseModel):
    game_id: RowIdValue
    group_id: RowIdValue | None = None
    played_on: Annotated[date, AfterValidator(validate_match_date)]
    duration_minutes: PlayingMinutes | None = None
    notes: Annotated[
        str | None, Field(max_length=MAXIMUM_NOTES_LENGTH), AfterValidator(turn_blank_into_none)
    ] = None
    mode: MatchMode
    sides: Annotated[list[MatchSideForm], Field(min_length=1, max_length=MAXIMUM_SIDES)]
    expansion_game_ids: Annotated[list[RowIdValue], Field(max_length=MAXIMUM_EXPANSIONS)] = []


class MatchPlayer(BaseModel):
    player_id: int
    name: str
    is_guest: bool
    can_invite: bool
    """The person added this guest, so they can send them an invitation."""


class MatchSideSummary(BaseModel):
    name: str | None
    score: float | None
    is_winner: bool
    players: list[MatchPlayer]


class NamedItem(BaseModel):
    id: int
    name: str


class MatchSummary(BaseModel):
    id: int
    game: GameReference
    group: NamedItem | None
    played_on: date
    duration_minutes: int | None
    notes: str | None
    mode: MatchMode
    sides: list[MatchSideSummary]
    expansions: list[NamedItem]
    is_won: bool | None
    """Whether the person asking won. Empty if they did not play."""
    can_edit: bool


class MatchPage(BaseModel):
    matches: list[MatchSummary]
    has_more: bool


class AvailablePlayer(BaseModel):
    player_id: int
    name: str
    is_guest: bool
    is_current_user: bool


class GuestForm(BaseModel):
    name: Annotated[str, AfterValidator(validate_guest_name)]


class GuestInvitationToken(BaseModel):
    token: Annotated[str, Field(max_length=MAXIMUM_TOKEN_LENGTH)]


class GuestInvitationPreview(BaseModel):
    guest_name: str
    inviter: str
    match_count: int
