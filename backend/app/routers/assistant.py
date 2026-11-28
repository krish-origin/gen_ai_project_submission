from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile

from ..config import Settings, get_settings
from ..deps import get_llm_service, get_store, process_optional_image
from ..schemas import DailyAdvisoryRequest, DailyAdvisoryResponse, KnowledgeResponse
from ..services.demo_analyzers import demo_daily_advisory, demo_knowledge_response
from ..services.domain_prompts import DAILY_ADVISORY_SYSTEM_PROMPT, KNOWLEDGE_SYSTEM_PROMPT
from ..services.llm_client import MultimodalLLMService
from ..services.weather_service import resolve_weather
from ..storage import HybridJSONStore

router = APIRouter(prefix="/api/assistant", tags=["Site & Knowledge Assistance"])


@router.post("/daily-advisory", response_model=DailyAdvisoryResponse)
async def get_daily_advisory(
    req: DailyAdvisoryRequest,
    provider: Optional[str] = Query(default=None),
    store: HybridJSONStore = Depends(get_store),
    llm: MultimodalLLMService = Depends(get_llm_service),
) -> DailyAdvisoryResponse:
    weather = await resolve_weather(req)

    user_prompt = (
        f"Location: {weather.location}\n"
        f"Weather Snapshot (source={weather.source}): {weather.temperature_c}°C, "
        f"{weather.humidity_pct}% humidity, wind {weather.wind_speed_kmh} km/h, "
        f"rain {weather.precipitation_mm} mm ({weather.condition_summary})\n"
        f"Crew Count: {req.crew_count}\n"
        f"Planned Activities: {', '.join(req.planned_activities)}\n"
        f"Site Notes: {req.site_notes or 'None'}"
    )

    result = llm.run_structured(
        module="daily_advisory",
        schema_model=DailyAdvisoryResponse,
        system_prompt=DAILY_ADVISORY_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        fallback_fn=lambda meta: demo_daily_advisory(req=req, weather=weather, metadata=meta),
        requested_provider=provider,
    )

    store.save_record(
        record_id=result.metadata.record_id,
        module="daily_advisory",
        title=f"Daily Advisory: {weather.location}",
        summary=result.executive_brief,
        analysis_mode=result.metadata.analysis_mode,
        created_at=result.metadata.created_at,
        payload=result.model_dump(),
    )
    return result


@router.post("/knowledge", response_model=KnowledgeResponse)
async def ask_construction_knowledge(
    question: str = Form(...),
    context: str = Form(default=""),
    provider: Optional[str] = Form(default=None),
    image: Optional[UploadFile] = File(default=None),
    settings: Settings = Depends(get_settings),
    store: HybridJSONStore = Depends(get_store),
    llm: MultimodalLLMService = Depends(get_llm_service),
) -> KnowledgeResponse:
    q_clean = question.strip()
    if len(q_clean) < 3:
        raise HTTPException(status_code=422, detail="Please enter a construction question of at least 3 characters.")

    raw_bytes, inspection, saved_name, image_url = await process_optional_image(image, settings, store)

    user_prompt = (
        f"Question: {q_clean}\n"
        f"Project/Site Context: {context.strip() or 'General'}\n"
        f"Image Diagnostics: valid={inspection.valid}, {inspection.notes}"
    )

    result = llm.run_structured(
        module="knowledge",
        schema_model=KnowledgeResponse,
        system_prompt=KNOWLEDGE_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        fallback_fn=lambda meta: demo_knowledge_response(
            question=q_clean,
            context=context.strip(),
            inspection=inspection,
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
        module="knowledge",
        title=f"Knowledge: {q_clean[:64]}",
        summary=result.direct_answer,
        analysis_mode=result.metadata.analysis_mode,
        created_at=result.metadata.created_at,
        payload=result.model_dump(),
        image_url=image_url,
    )
    return result
