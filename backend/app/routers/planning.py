from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query

from ..deps import get_llm_service, get_store
from ..schemas import PlanningRequest, PlanningResponse
from ..services.demo_analyzers import demo_planning_response
from ..services.domain_prompts import PLANNING_SYSTEM_PROMPT
from ..services.llm_client import MultimodalLLMService
from ..storage import HybridJSONStore

router = APIRouter(prefix="/api/planning", tags=["Project Planning"])


@router.post("/generate", response_model=PlanningResponse)
def generate_project_plan(
    req: PlanningRequest,
    provider: Optional[str] = Query(default=None),
    store: HybridJSONStore = Depends(get_store),
    llm: MultimodalLLMService = Depends(get_llm_service),
) -> PlanningResponse:
    user_prompt = (
        f"Project Name: {req.project_name}\n"
        f"Type: {req.project_type}\n"
        f"Built-up Area: {req.built_up_area_sqft} sq.ft across {req.floors} floor(s)\n"
        f"Quality Tier: {req.quality_tier}\n"
        f"Location: {req.location}\n"
        f"Soil Type: {req.soil_type}\n"
        f"Output Currency: {req.currency}\n"
        f"Special Requirements: {req.special_requirements or 'None'}"
    )

    result = llm.run_structured(
        module="planning",
        schema_model=PlanningResponse,
        system_prompt=PLANNING_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        fallback_fn=lambda meta: demo_planning_response(req=req, metadata=meta),
        requested_provider=provider,
    )

    store.save_record(
        record_id=result.metadata.record_id,
        module="planning",
        title=f"Plan: {req.project_name} ({req.built_up_area_sqft:,.0f} sq.ft)",
        summary=result.executive_summary,
        analysis_mode=result.metadata.analysis_mode,
        created_at=result.metadata.created_at,
        payload=result.model_dump(),
    )
    return result
