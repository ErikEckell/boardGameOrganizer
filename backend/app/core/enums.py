from enum import StrEnum


class MatchMode(StrEnum):
    COMPETITIVE = "competitive"
    COOPERATIVE = "cooperative"
    TEAM_BASED = "team_based"


class GameNameKind(StrEnum):
    PRIMARY = "primary"
    ALTERNATIVE = "alternative"
    MISSPELLING = "misspelling"
