from collections.abc import Mapping

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

REQUIRED_FIELD_MESSAGE = "Completa este campo."
INVALID_EMAIL_MESSAGE = "Escribe un correo completo, como nombre@ejemplo.com."
INVALID_FIELD_MESSAGE = "Revisa este campo."
INVALID_FORM_MESSAGE = "Revisa los campos marcados."
MESSAGES_BY_VALIDATION_TYPE = {
    "missing": REQUIRED_FIELD_MESSAGE,
    "string_too_long": "Es demasiado largo.",
    "int_parsing": "Escribe un número entero.",
    "int_from_float": "Escribe un número entero.",
    "greater_than_equal": "El número es demasiado bajo.",
    "less_than_equal": "El número es demasiado alto.",
}
CUSTOM_VALIDATION_TYPE = "value_error"
EMAIL_FIELD = "email"


class AppError(Exception):
    """An expected problem, with a message ready to show to the person using the app."""

    status_code = status.HTTP_400_BAD_REQUEST

    def __init__(self, message: str, field_errors: Mapping[str, str] | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.field_errors = dict(field_errors or {})


class InvalidFieldError(AppError):
    status_code = status.HTTP_422_UNPROCESSABLE_CONTENT

    def __init__(self, field: str, message: str) -> None:
        super().__init__(INVALID_FORM_MESSAGE, {field: message})


class NotLoggedInError(AppError):
    status_code = status.HTTP_401_UNAUTHORIZED

    def __init__(self, message: str = "Inicia sesión para continuar.") -> None:
        super().__init__(message)


class ForbiddenError(AppError):
    status_code = status.HTTP_403_FORBIDDEN


class NotFoundError(AppError):
    status_code = status.HTTP_404_NOT_FOUND


class ConflictError(AppError):
    status_code = status.HTTP_409_CONFLICT


class TooManyAttemptsError(AppError):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS

    def __init__(self) -> None:
        super().__init__("Demasiados intentos. Espera unos minutos y vuelve a probar.")


class ExternalServiceError(AppError):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE


def build_error_response(
    status_code: int, message: str, field_errors: Mapping[str, str]
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content=jsonable_encoder({"message": message, "field_errors": field_errors}),
    )


def handle_app_error(_request: Request, error: Exception) -> JSONResponse:
    assert isinstance(error, AppError)
    return build_error_response(error.status_code, error.message, error.field_errors)


def handle_validation_error(_request: Request, error: Exception) -> JSONResponse:
    """Never repeats what the person sent, because it can include a password."""
    assert isinstance(error, RequestValidationError)
    field_errors: dict[str, str] = {}
    for problem in error.errors():
        field = ".".join(str(part) for part in problem["loc"][1:])
        if problem["type"] == CUSTOM_VALIDATION_TYPE and "error" in problem.get("ctx", {}):
            message = str(problem["ctx"]["error"])
        elif problem["type"] == CUSTOM_VALIDATION_TYPE and field == EMAIL_FIELD:
            message = INVALID_EMAIL_MESSAGE
        else:
            message = MESSAGES_BY_VALIDATION_TYPE.get(problem["type"], INVALID_FIELD_MESSAGE)
        field_errors.setdefault(field, message)
    return build_error_response(
        status.HTTP_422_UNPROCESSABLE_CONTENT, INVALID_FORM_MESSAGE, field_errors
    )


def register_error_handlers(application: FastAPI) -> None:
    application.add_exception_handler(AppError, handle_app_error)
    application.add_exception_handler(RequestValidationError, handle_validation_error)
