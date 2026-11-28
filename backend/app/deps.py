from __future__ import annotations

from functools import lru_cache
from typing import Optional

from fastapi import HTTPException, UploadFile

from .config import Settings, get_settings
from .services.image_utils import ImageInspection, inspect_image_bytes
from .services.llm_client import MultimodalLLMService
from .storage import HybridJSONStore


@lru_cache
def get_store() -> HybridJSONStore:
    return HybridJSONStore(get_settings())


@lru_cache
def get_llm_service() -> MultimodalLLMService:
    return MultimodalLLMService(get_settings())


async def process_optional_image(
    image: Optional[UploadFile],
    settings: Settings,
    store: HybridJSONStore,
) -> tuple[Optional[bytes], ImageInspection, Optional[str], Optional[str]]:
    """Read, size-check, inspect, and persist an uploaded image if provided."""
    if image is None or not image.filename:
        return None, inspect_image_bytes(None), None, None

    raw_bytes = await image.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Uploaded image exceeds maximum allowed size of {settings.max_upload_mb} MB.",
        )

    inspection = inspect_image_bytes(raw_bytes, image.filename)
    saved_name: Optional[str] = None
    image_url: Optional[str] = None
    if inspection.valid:
        saved_name, image_url = store.save_upload(image.filename, raw_bytes)

    return raw_bytes, inspection, saved_name, image_url
