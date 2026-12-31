from enum import StrEnum


class MatchMode(StrEnum):
    COMPETITIVE = "competitive"
    COOPERATIVE = "cooperative"
    TEAM_BASED = "team_based"


class GameDifficulty(StrEnum):
    """Groups the complexity that BGG gives from 1 to 5, because people do not think in decimals."""

    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class GameNameKind(StrEnum):
    PRIMARY = "primary"
    ALTERNATIVE = "alternative"
    MISSPELLING = "misspelling"


class GameNameSource(StrEnum):
    """Names from BGG disappear if someone undoes the link with it."""

    USER = "user"
    BGG = "bgg"


class BggLinkStatus(StrEnum):
    """Why a game added by hand has no data from BGG yet."""

    PENDING = "pending"
    NEEDS_CONFIRMATION = "needs_confirmation"
    DISMISSED = "dismissed"


class GameList(StrEnum):
    """The lists each person keeps. They point to games of the shared catalog."""

    COLLECTION = "collection"
    FAVORITES = "favorites"
    WISHLIST = "wishlist"


class GroupRole(StrEnum):
    OWNER = "owner"
    MEMBER = "member"


class EmailDelivery(StrEnum):
    DISABLED = "disabled"
    CONSOLE = "console"
    SMTP = "smtp"


class EmailTemplate(StrEnum):
    """Each value is the name of a file in app/integrations/email/templates."""

    WELCOME = "welcome"
    PASSWORD_RESET = "password_reset"
    GROUP_INVITATION = "group_invitation"
    GUEST_INVITATION = "guest_invitation"


class EmailActionPurpose(StrEnum):
    PASSWORD_RESET = "password_reset"
    GUEST_INVITATION = "guest_invitation"


class RateLimitedAction(StrEnum):
    LOGIN = "login"
    REGISTRATION = "registration"
    PASSWORD_RESET_REQUEST = "password_reset_request"
    EMAIL_INVITATION = "email_invitation"
    BGG_REQUEST = "bgg_request"
