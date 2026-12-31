from app.integrations.email.senders import OutgoingEmail

PASSWORD_RESET_PATH = "/reset-password"


def build_password_reset_email(
    recipient: str, username: str, app_base_url: str, reset_token: str
) -> OutgoingEmail:
    """The token goes after the #, which browsers never send, so servers cannot log it."""
    reset_link = f"{app_base_url}{PASSWORD_RESET_PATH}#{reset_token}"
    return OutgoingEmail(
        recipient=recipient,
        subject="Elige una nueva contraseña",
        body=(
            f"Hola, {username}:\n\n"
            "Abre este enlace para elegir una nueva contraseña. "
            "Sirve una sola vez, durante 1 hora:\n\n"
            f"{reset_link}\n\n"
            "Si no lo pediste, ignora este correo. Tu contraseña no cambia.\n"
        ),
    )
