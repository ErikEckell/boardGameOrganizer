from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel

from app.core.enums import GroupRole
from app.models.group import MAXIMUM_GROUP_NAME_LENGTH
from app.schemas.game import GameSummary


def validate_group_name(name: str) -> str:
    clean_name = " ".join(name.split())
    if not clean_name:
        raise ValueError("Escribe el nombre del grupo.")
    if len(clean_name) > MAXIMUM_GROUP_NAME_LENGTH:
        raise ValueError(f"Usa {MAXIMUM_GROUP_NAME_LENGTH} caracteres como máximo.")
    return clean_name


class GroupForm(BaseModel):
    name: Annotated[str, AfterValidator(validate_group_name)]


class GroupSummary(BaseModel):
    id: int
    name: str
    role: GroupRole
    member_count: int


class GroupMemberSummary(BaseModel):
    user_id: int
    username: str
    role: GroupRole


class GroupDetails(GroupSummary):
    members: list[GroupMemberSummary]


class GroupInvite(BaseModel):
    code: str
    expires_at: datetime


class GroupInvitePreview(BaseModel):
    """What someone sees before joining. It never tells who the members are."""

    group_name: str
    member_count: int
    group_id: int | None
    """Only for someone who already belongs to the group."""


class GroupGame(GameSummary):
    owners: list[str]
    wishers: list[str]


class GroupGamePage(BaseModel):
    games: list[GroupGame]
    has_more: bool
