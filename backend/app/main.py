from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import get_settings
from .deps import get_store
from .routers import assistant, cracks, health, history, planning, safety, valuation


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Initialize in-memory + JSON storage and upload directory on startup
    get_store()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="AI-Powered Multimodal Construction Intelligence Platform API",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Ensure uploads dir exists before mounting static files
    settings.uploads_path.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(settings.uploads_path)), name="uploads")

    app.include_router(health.router)
    app.include_router(safety.router)
    app.include_router(cracks.router)
    app.include_router(planning.router)
    app.include_router(valuation.router)
    app.include_router(assistant.router)
    app.include_router(history.router)

    return app


app = create_app()
