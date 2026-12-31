from app.integrations.email.senders import OutgoingEmail

APP_NAME = "Meeplario"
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


def build_welcome_email(recipient: str, username: str, app_base_url: str) -> OutgoingEmail:
    return OutgoingEmail(
        recipient=recipient,
        subject=f"Te damos la bienvenida a {APP_NAME}",
        body=(
            f"Hola, {username}:\n\n"
            f"Tu cuenta de {APP_NAME} ya está lista. "
            "Aquí podrás organizar tus juegos de mesa y las partidas con quienes juegas:\n\n"
            f"{app_base_url}\n\n"
            "Entra siempre con este correo. Los demás solo ven tu nombre de usuario.\n\n"
            "Si no creaste esta cuenta, alguien escribió tu correo por error. "
            "Puedes ignorar este mensaje.\n"
        ),
    )
