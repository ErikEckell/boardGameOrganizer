import re
from datetime import timedelta

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import GameList
from app.models.authentication import EmailActionToken
from tests.conftest import Member, RecordingEmailSender
from tests.integration.helpers import insert_games, insert_group, insert_list_entries
from tests.integration.test_matches import add_guest, build_side, read_winners, save_match


@pytest.fixture
def azul(ana: Member, database_session: Session) -> int:
    [game_id] = insert_games(database_session, "Azul")
    insert_list_entries(database_session, GameList.COLLECTION, ana.user_id, game_id)
    return game_id


def invite(member: Member, player_id: int, email_sender: RecordingEmailSender) -> str:
    response = member.post(
        f"/api/guests/{player_id}/email-invitations", json={"email": "luis@example.com"}
    )
    assert response.status_code == status.HTTP_204_NO_CONTENT, response.text
    link = re.search(r"/guest-invitation#(\S+)", email_sender.emails[-1].body)
    assert link is not None
    return link.group(1)


def test_the_same_name_is_the_same_guest(ana: Member, erik: Member) -> None:
    luis = add_guest(ana, "Luis")

    assert add_guest(ana, "  LUIS ") == luis
    assert add_guest(erik, "Luis") != luis


@pytest.mark.parametrize("name", ["", "  ", "a" * 51])
def test_guest_name_is_checked(ana: Member, name: str) -> None:
    response = ana.post("/api/guests", json={"name": name})

    assert list(response.json()["field_errors"]) == ["name"]


def test_accepting_the_invitation_keeps_the_history(
    ana: Member,
    erik: Member,
    api_client: TestClient,
    azul: int,
    email_sender: RecordingEmailSender,
) -> None:
    luis = add_guest(ana, "Luis")
    match_id = save_match(
        ana, azul, build_side(ana.player_id), build_side(luis, is_winner=True)
    ).json()["id"]
    token = invite(ana, luis, email_sender)

    preview = api_client.post("/api/guest-invitations/preview", json={"token": token})
    accepted = erik.post("/api/guest-invitations/accept", json={"token": token})

    assert preview.json() == {"guest_name": "Luis", "inviter": "ana", "match_count": 1}
    assert accepted.status_code == status.HTTP_204_NO_CONTENT
    match = erik.get(f"/api/matches/{match_id}").json()
    assert (match["is_won"], read_winners(match)) == (True, ["erik"])
    assert "Luis" not in ana.get("/api/match-options/players").text
    repeated = erik.post("/api/guest-invitations/accept", json={"token": token})
    assert repeated.status_code == status.HTTP_400_BAD_REQUEST


def test_someone_who_played_against_the_guest_is_not_the_guest(
    ana: Member,
    erik: Member,
    azul: int,
    email_sender: RecordingEmailSender,
    database_session: Session,
) -> None:
    insert_group(database_session, ana.user_id, erik.user_id)
    luis = add_guest(ana, "Luis")
    save_match(ana, azul, build_side(erik.player_id), build_side(luis, is_winner=True))
    token = invite(ana, luis, email_sender)

    rejected = erik.post("/api/guest-invitations/accept", json={"token": token})

    assert rejected.status_code == status.HTTP_409_CONFLICT
    # The invitation is still valid for the right person.
    preview = erik.post("/api/guest-invitations/preview", json={"token": token})
    assert preview.status_code == status.HTTP_200_OK


def test_expired_or_invented_invitations_do_not_work(
    ana: Member, erik: Member, email_sender: RecordingEmailSender, database_session: Session
) -> None:
    token = invite(ana, add_guest(ana, "Luis"), email_sender)
    database_session.execute(
        update(EmailActionToken).values(expires_at=get_current_time() - timedelta(seconds=1))
    )
    database_session.commit()

    for invalid_token in (token, "inventado", ""):
        response = erik.post("/api/guest-invitations/accept", json={"token": invalid_token})
        assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_a_guest_invitation_cannot_reset_a_password(
    ana: Member, api_client: TestClient, email_sender: RecordingEmailSender
) -> None:
    token = invite(ana, add_guest(ana, "Luis"), email_sender)

    response = api_client.post(
        "/api/auth/password-resets", json={"token": token, "password": "a-new-password"}
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_only_its_creator_invites_a_guest(
    ana: Member, erik: Member, email_sender: RecordingEmailSender
) -> None:
    luis = add_guest(ana, "Luis")

    for player_id in (luis, ana.player_id, 999_999_999):
        response = erik.post(
            f"/api/guests/{player_id}/email-invitations", json={"email": "luis@example.com"}
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND
    assert email_sender.emails == []


def test_failed_invitation_can_be_sent_again(
    ana: Member, email_sender: RecordingEmailSender
) -> None:
    luis = add_guest(ana, "Luis")
    email_sender.is_failing = True
    failed = ana.post(f"/api/guests/{luis}/email-invitations", json={"email": "luis@example.com"})
    email_sender.is_failing = False

    assert failed.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    assert invite(ana, luis, email_sender)
