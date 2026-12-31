import pytest

from app.core.enums import EmailTemplate
from app.integrations.email.templates import TEMPLATES, TEMPLATES_FOLDER, build_email

VALUES = {
    EmailTemplate.WELCOME: {"username": "ana", "app_link": "https://example.com"},
    EmailTemplate.PASSWORD_RESET: {"username": "ana", "reset_link": "https://example.com/#a"},
    EmailTemplate.GROUP_INVITATION: {
        "inviter": "erik",
        "group_name": "Los jueves",
        "invite_link": "https://example.com/join/a",
    },
    EmailTemplate.GUEST_INVITATION: {
        "inviter": "erik",
        "guest_name": "Luis",
        "invite_link": "https://example.com/guest#a",
    },
}


@pytest.mark.parametrize("template", EmailTemplate)
def test_every_template_is_complete(template: EmailTemplate) -> None:
    email = build_email(template, "ana@example.com", **VALUES[template])

    assert email.recipient == "ana@example.com"
    assert email.subject
    assert email.body.startswith("Hola")
    assert "$" not in email.subject + email.body
    for value in VALUES[template].values():
        assert value in email.body


def test_missing_value_is_an_error() -> None:
    with pytest.raises(KeyError):
        build_email(EmailTemplate.WELCOME, "ana@example.com", username="ana")


def test_values_are_never_read_as_part_of_the_template() -> None:
    email = build_email(
        EmailTemplate.WELCOME, "ana@example.com", username="$app_link", app_link="link"
    )

    assert "Hola, $app_link:" in email.body


def test_there_are_no_forgotten_files() -> None:
    assert {file.stem for file in TEMPLATES_FOLDER.iterdir()} == {str(name) for name in TEMPLATES}
