from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile

from ..config import Settings, get_settings
from ..deps import get_llm_service, get_store, process_optional_image
from ..schemas import SafetyAnalysisResponse
from ..services.demo_analyzers import demo_safety_analysis
from ..services.domain_prompts import SAFETY_SYSTEM_PROMPT
from ..services.llm_client import MultimodalLLMService
from ..storage import HybridJSONStore

router = APIRouter(prefix="/api/safety", tags=["Safety Monitoring"])


@router.post("/analyze", response_model=SafetyAnalysisResponse)
async def analyze_site_safety(
    image: Optional[UploadFile] = File(default=None),
    site_zone: str = Form(default="Main Structural Bay"),
    work_phase: str = Form(default="Superstructure RCC & Formwork"),
    notes: str = Form(default=""),
    provider: Optional[str] = Form(default=None),
    settings: Settings = Depends(get_settings),
    store: HybridJSONStore = Depends(get_store),
    llm: MultimodalLLMService = Depends(get_llm_service),
) -> SafetyAnalysisResponse:
    raw_bytes, inspection, saved_name, image_url = await process_optional_image(image, settings, store)

    user_prompt = (
        f"Site Zone: {site_zone.strip() or 'General Zone'}\n"
        f"Work Phase: {work_phase.strip() or 'General Construction'}\n"
        f"Supervisor Notes: {notes.strip() or 'None'}\n"
        f"Pre-check Image Diagnostics: valid={inspection.valid}, status={inspection.quality_status}, {inspection.notes}"
    )

    result = llm.run_structured(
        module="safety",
        schema_model=SafetyAnalysisResponse,
        system_prompt=SAFETY_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        fallback_fn=lambda meta: demo_safety_analysis(
            inspection=inspection,
            site_zone=site_zone.strip() or "General Zone",
            work_phase=work_phase.strip() or "General Construction",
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
        module="safety",
        title=f"Safety Audit: {site_zone.strip() or 'Site Zone'}",
        summary=result.summary,
        analysis_mode=result.metadata.analysis_mode,
        created_at=result.metadata.created_at,
        payload=result.model_dump(),
        image_url=image_url,
    )
    return result
