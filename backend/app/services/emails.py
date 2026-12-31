import logging

from app.core.enums import EmailTemplate
from app.integrations.email.senders import EmailDeliveryError, EmailSender
from app.integrations.email.templates import build_email

logger = logging.getLogger(__name__)


def send_email(
    email_sender: EmailSender | None, template: EmailTemplate, recipient: str, **values: str
) -> bool:
    """Sends any email of the app. Tells whether it was sent, and never stops the main action."""
    if email_sender is None:
        return False
    try:
        email_sender.send(build_email(template, recipient, **values))
    except EmailDeliveryError:
        logger.exception("The %s email could not be sent", template)
        return False
    return True
