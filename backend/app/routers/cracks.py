from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile

from ..config import Settings, get_settings
from ..deps import get_llm_service, get_store, process_optional_image
from ..schemas import CrackAnalysisResponse
from ..services.demo_analyzers import demo_crack_analysis
from ..services.domain_prompts import CRACK_SYSTEM_PROMPT
from ..services.llm_client import MultimodalLLMService
from ..storage import HybridJSONStore

router = APIRouter(prefix="/api/cracks", tags=["Crack Analysis"])


@router.post("/analyze", response_model=CrackAnalysisResponse)
async def analyze_crack(
    image: Optional[UploadFile] = File(default=None),
    structural_element: str = Form(default="Load-Bearing Wall"),
    material: str = Form(default="Reinforced Concrete (RCC)"),
    notes: str = Form(default=""),
    provider: Optional[str] = Form(default=None),
    settings: Settings = Depends(get_settings),
    store: HybridJSONStore = Depends(get_store),
    llm: MultimodalLLMService = Depends(get_llm_service),
) -> CrackAnalysisResponse:
    raw_bytes, inspection, saved_name, image_url = await process_optional_image(image, settings, store)

    user_prompt = (
        f"Structural Element: {structural_element.strip() or 'Structural Surface'}\n"
        f"Material: {material.strip() or 'Concrete'}\n"
        f"Inspector Notes: {notes.strip() or 'None'}\n"
        f"Pre-check Image Diagnostics: valid={inspection.valid}, status={inspection.quality_status}, {inspection.notes}"
    )

    result = llm.run_structured(
        module="cracks",
        schema_model=CrackAnalysisResponse,
        system_prompt=CRACK_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        fallback_fn=lambda meta: demo_crack_analysis(
            inspection=inspection,
            structural_element=structural_element.strip() or "Structural Surface",
            material=material.strip() or "Concrete",
            notes=notes.strip(),
            metadata=meta,
        ),
        image_bytes=raw_bytes,
        inspection=inspection,
        image_filename=saved_name,
        image_url=image_url,
        requested_provider=provider,
    )

    store.save_record(
        record_id=result.metadata.record_id,
        module="cracks",
        title=f"Crack Scan: {structural_element.strip() or 'Element'}",
        summary=result.summary,
        analysis_mode=result.metadata.analysis_mode,
        created_at=result.metadata.created_at,
        payload=result.model_dump(),
        image_url=image_url,
    )
    return result
