from __future__ import annotations

from fastapi import APIRouter, Depends

from ..config import Settings, get_settings
from ..deps import get_store
from ..schemas import CURRENCY_META
from ..storage import HybridJSONStore

router = APIRouter(prefix="/api", tags=["System"])


@router.get("/health")
def health_check(
    settings: Settings = Depends(get_settings),
    store: HybridJSONStore = Depends(get_store),
) -> dict:
    return {
        "status": "ok",
        "app_name": settings.app_name,
        "version": settings.app_version,
        "configured_provider": settings.llm_provider,
        "gemini_configured": bool(settings.gemini_api_key.strip()),
        "openai_configured": bool(settings.openai_api_key.strip()),
        "allow_demo_fallback": settings.allow_demo_fallback,
        "default_currency": settings.default_currency,
        "storage": store.stats(),
    }


@router.get("/config")
def get_frontend_config(settings: Settings = Depends(get_settings)) -> dict:
    return {
        "default_currency": settings.default_currency,
        "currencies": CURRENCY_META,
        "providers": [
            {
                "id": "gemini",
                "label": "Google Gemini",
                "model": settings.gemini_model,
                "configured": bool(settings.gemini_api_key.strip()),
            },
            {
                "id": "openai",
                "label": "OpenAI Vision",
                "model": settings.openai_model,
                "configured": bool(settings.openai_api_key.strip()),
            },
            {
                "id": "demo",
                "label": "Built-in Demo Analyzer",
                "model": "deterministic-construction-v1",
                "configured": True,
            },
        ],
        "active_provider": settings.llm_provider,
    }
