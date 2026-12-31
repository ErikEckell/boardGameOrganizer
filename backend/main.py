from fastapi import APIRouter, FastAPI

from app.core.errors import register_error_handlers
from app.routers import (
    authentication,
    bgg,
    game_lists,
    games,
    groups,
    guests,
    health,
    matches,
    reviews,
    statistics,
)

API_PREFIX = "/api"


def create_app() -> FastAPI:
    application = FastAPI(
        title="Meeplario",
        docs_url=f"{API_PREFIX}/docs",
        redoc_url=None,
        openapi_url=f"{API_PREFIX}/openapi.json",
    )
    api_router = APIRouter(prefix=API_PREFIX)
    api_router.include_router(health.router)
    api_router.include_router(authentication.router)
    api_router.include_router(games.router)
    api_router.include_router(bgg.router)
    api_router.include_router(bgg.links_router)
    api_router.include_router(bgg.scheduled_tasks_router)
    api_router.include_router(game_lists.router)
    api_router.include_router(groups.router)
    api_router.include_router(groups.invites_router)
    api_router.include_router(groups.suggestions_router)
    api_router.include_router(guests.router)
    api_router.include_router(guests.invitations_router)
    api_router.include_router(matches.router)
    api_router.include_router(matches.options_router)
    api_router.include_router(reviews.router)
    api_router.include_router(reviews.rankings_router)
    api_router.include_router(statistics.router)
    application.include_router(api_router)
    register_error_handlers(application)
    return application


app = create_app()
