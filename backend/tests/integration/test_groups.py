from datetime import timedelta

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.models.group import GroupInviteLink
from tests.conftest import Member, MemberFactory, RecordingEmailSender
from tests.integration.helpers import insert_group


def get_invite_code(member: Member, group_id: int) -> str:
    code = member.post(f"/api/groups/{group_id}/invite-link").json()["code"]
    assert isinstance(code, str)
    return code


def read_roles(member: Member, group_id: int) -> dict[str, str]:
    members = member.get(f"/api/groups/{group_id}").json()["members"]
    return {person["username"]: person["role"] for person in members}


def test_group_is_created_with_its_owner(ana: Member) -> None:
    created = ana.post("/api/groups", json={"name": "  Los   jueves "})

    assert created.status_code == status.HTTP_201_CREATED
    assert ana.get("/api/groups").json() == [
        {"id": created.json()["id"], "name": "Los jueves", "role": "owner", "member_count": 1}
    ]


@pytest.mark.parametrize("name", ["", "   ", "a" * 61])
def test_group_name_is_checked(ana: Member, name: str) -> None:
    response = ana.post("/api/groups", json={"name": name})

    assert list(response.json()["field_errors"]) == ["name"]


def test_group_never_shows_emails(ana: Member, erik: Member, database_session: Session) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)

    assert "@" not in erik.get(f"/api/groups/{group_id}").text


def test_joining_with_the_link_can_be_repeated(
    ana: Member, erik: Member, api_client: TestClient, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id)
    code = get_invite_code(ana, group_id)

    preview = api_client.get(f"/api/group-invites/{code}").json()
    for person in (erik, erik, ana):
        joined = person.post(f"/api/group-invites/{code}/join")
        assert joined.status_code == status.HTTP_200_OK

    assert preview == {"group_name": "Los jueves", "member_count": 1, "group_id": None}
    assert erik.get(f"/api/group-invites/{code}").json()["group_id"] == group_id
    assert read_roles(ana, group_id) == {"ana": "owner", "erik": "member"}


def test_link_is_shared_until_the_owner_cancels_it(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    path = f"/api/groups/{group_id}/invite-link"
    code = get_invite_code(ana, group_id)
    assert get_invite_code(erik, group_id) == code

    assert erik.delete(path).status_code == status.HTTP_403_FORBIDDEN
    assert ana.delete(path).status_code == status.HTTP_204_NO_CONTENT

    cancelled = erik.post(f"/api/group-invites/{code}/join")
    assert cancelled.status_code == status.HTTP_404_NOT_FOUND
    assert get_invite_code(ana, group_id) != code


def test_expired_or_invented_links_do_not_work(
    ana: Member, erik: Member, database_session: Session
) -> None:
    code = get_invite_code(ana, insert_group(database_session, ana.user_id))
    database_session.execute(
        update(GroupInviteLink).values(expires_at=get_current_time() - timedelta(seconds=1))
    )
    database_session.commit()

    for invalid_code in (code, "inventado"):
        response = erik.post(f"/api/group-invites/{invalid_code}/join")
        assert response.status_code == status.HTTP_404_NOT_FOUND


def test_outsiders_cannot_see_or_change_a_group(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id)
    path = f"/api/groups/{group_id}"

    responses = [
        erik.get(path),
        erik.patch(path, json={"name": "Otro"}),
        erik.delete(path),
        erik.delete(f"{path}/members/{ana.user_id}"),
        erik.get(f"{path}/games"),
        erik.post(f"{path}/invite-link"),
        erik.get("/api/game-suggestions", params={"group_id": group_id}),
    ]

    assert {response.status_code for response in responses} == {status.HTTP_404_NOT_FOUND}
    assert read_roles(ana, group_id) == {"ana": "owner"}


def test_members_can_leave_but_not_manage(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    path = f"/api/groups/{group_id}"

    assert erik.patch(path, json={"name": "Otro"}).status_code == status.HTTP_403_FORBIDDEN
    assert erik.delete(path).status_code == status.HTTP_403_FORBIDDEN
    removed_owner = erik.delete(f"{path}/members/{ana.user_id}")
    assert removed_owner.status_code == status.HTTP_403_FORBIDDEN
    left = erik.delete(f"{path}/members/{erik.user_id}")

    assert left.status_code == status.HTTP_204_NO_CONTENT
    assert erik.get("/api/groups").json() == []


def test_owner_can_rename_remove_people_and_delete(
    ana: Member, erik: Member, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id, erik.user_id)
    path = f"/api/groups/{group_id}"

    assert ana.patch(path, json={"name": "Los viernes"}).json()["name"] == "Los viernes"
    ana.delete(f"{path}/members/{erik.user_id}")
    assert read_roles(ana, group_id) == {"ana": "owner"}
    assert ana.delete(path).status_code == status.HTTP_204_NO_CONTENT
    assert ana.get(path).status_code == status.HTTP_404_NOT_FOUND


def test_a_group_always_has_one_owner_and_disappears_when_empty(
    ana: Member, erik: Member, create_member: MemberFactory, database_session: Session
) -> None:
    luis = create_member("luis")
    group_id = insert_group(database_session, ana.user_id, erik.user_id, luis.user_id)
    path = f"/api/groups/{group_id}/members"

    ana.delete(f"{path}/{ana.user_id}")
    assert read_roles(luis, group_id) == {"erik": "owner", "luis": "member"}

    erik.delete(f"{path}/{luis.user_id}")
    erik.delete(f"{path}/{erik.user_id}")
    assert erik.get("/api/groups").json() == []


def test_invitation_by_email_carries_the_link(
    ana: Member, email_sender: RecordingEmailSender, database_session: Session
) -> None:
    group_id = insert_group(database_session, ana.user_id)

    response = ana.post(
        f"/api/groups/{group_id}/email-invitations", json={"email": "luis@example.com"}
    )

    assert response.status_code == status.HTTP_204_NO_CONTENT
    [email] = email_sender.emails
    assert email.recipient == "luis@example.com"
    assert email.subject.startswith("ana te invita")
    assert f"/join/{get_invite_code(ana, group_id)}" in email.body


def test_failed_invitation_can_be_sent_again(
    ana: Member, email_sender: RecordingEmailSender, database_session: Session
) -> None:
    path = f"/api/groups/{insert_group(database_session, ana.user_id)}/email-invitations"
    email_sender.is_failing = True
    failed = ana.post(path, json={"email": "luis@example.com"})
    email_sender.is_failing = False
    repeated = ana.post(path, json={"email": "luis@example.com"})

    assert failed.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    assert repeated.status_code == status.HTTP_204_NO_CONTENT


def test_groups_need_a_session(api_client: TestClient) -> None:
    responses = [
        api_client.get("/api/groups"),
        api_client.post("/api/groups", json={"name": "Los jueves"}),
        api_client.post("/api/group-invites/codigo/join"),
        api_client.get("/api/game-suggestions"),
    ]

    assert {response.status_code for response in responses} == {status.HTTP_401_UNAUTHORIZED}
