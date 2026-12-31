from pathlib import Path
from string import Template

from app.core.enums import EmailTemplate
from app.integrations.email.senders import OutgoingEmail

TEMPLATES_FOLDER = Path(__file__).parent / "templates"
SUBJECT_PREFIX = "Asunto: "


def read_template(template: EmailTemplate) -> tuple[Template, Template]:
    """The first line of the file is the subject, and the rest is the message."""
    text = (TEMPLATES_FOLDER / f"{template}.txt").read_text(encoding="utf-8")
    subject_line, _, body = text.partition("\n")
    if not subject_line.startswith(SUBJECT_PREFIX) or not body.strip():
        raise ValueError(f"The email template {template} needs a subject and a message")
    return Template(subject_line.removeprefix(SUBJECT_PREFIX).strip()), Template(body.lstrip())


# Read once when the app starts, so a missing or broken file is noticed at once.
TEMPLATES = {template: read_template(template) for template in EmailTemplate}


def build_email(template: EmailTemplate, recipient: str, **values: str) -> OutgoingEmail:
    """Fails if a value is missing, so nobody receives an email with a gap."""
    subject, body = TEMPLATES[template]
    return OutgoingEmail(
        recipient=recipient, subject=subject.substitute(values), body=body.substitute(values)
    )
