from enum import StrEnum


class MatchMode(StrEnum):
    COMPETITIVE = "competitive"
    COOPERATIVE = "cooperative"
    TEAM_BASED = "team_based"


class GameNameKind(StrEnum):
    PRIMARY = "primary"
    ALTERNATIVE = "alternative"
    MISSPELLING = "misspelling"


class EmailDelivery(StrEnum):
    DISABLED = "disabled"
    CONSOLE = "console"
    SMTP = "smtp"


class EmailActionPurpose(StrEnum):
    PASSWORD_RESET = "password_reset"


class RateLimitedAction(StrEnum):
    LOGIN = "login"
    REGISTRATION = "registration"
    PASSWORD_RESET_REQUEST = "password_reset_request"
