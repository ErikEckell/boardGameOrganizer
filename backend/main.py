from fastapi import APIRouter, FastAPI

from app.routers import games, health

API_PREFIX = "/api"


def create_app() -> FastAPI:
    application = FastAPI(
        title="boardGameOrganizer",
        docs_url=f"{API_PREFIX}/docs",
        redoc_url=None,
        openapi_url=f"{API_PREFIX}/openapi.json",
    )
    api_router = APIRouter(prefix=API_PREFIX)
    api_router.include_router(health.router)
    api_router.include_router(games.router)
    application.include_router(api_router)
    return application


app = create_app()
