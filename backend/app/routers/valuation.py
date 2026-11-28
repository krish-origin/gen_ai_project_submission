from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from ..config import Settings, get_settings
from ..deps import get_llm_service, get_store, process_optional_image
from ..schemas import CURRENCY_META, CurrencyCode, ValuationResponse
from ..services.demo_analyzers import demo_valuation_response
from ..services.domain_prompts import VALUATION_SYSTEM_PROMPT
from ..services.llm_client import MultimodalLLMService
from ..storage import HybridJSONStore

router = APIRouter(prefix="/api/valuation", tags=["Real Estate Valuation"])


@router.post("/estimate", response_model=ValuationResponse)
async def estimate_property_valuation(
    property_title: str = Form(default="Residential Property"),
    location: str = Form(default="Bengaluru, India"),
    property_type: str = Form(default="apartment"),
    area_sqft: float = Form(default=1450.0),
    age_years: int = Form(default=4),
    bedrooms: int = Form(default=3),
    amenities: str = Form(default="Covered parking, Elevator, Backup power"),
    currency: CurrencyCode = Form(default="INR"),
    notes: str = Form(default=""),
    provider: Optional[str] = Form(default=None),
    image: Optional[UploadFile] = File(default=None),
    settings: Settings = Depends(get_settings),
    store: HybridJSONStore = Depends(get_store),
    llm: MultimodalLLMService = Depends(get_llm_service),
) -> ValuationResponse:
    if area_sqft <= 10 or area_sqft > 10_000_000:
        raise HTTPException(status_code=422, detail="area_sqft must be between 10 and 10,000,000.")
    if age_years < 0 or age_years > 200:
        raise HTTPException(status_code=422, detail="age_years must be between 0 and 200.")
    if bedrooms < 0 or bedrooms > 100:
        raise HTTPException(status_code=422, detail="bedrooms must be between 0 and 100.")
    if currency not in CURRENCY_META:
        raise HTTPException(status_code=422, detail="Unsupported currency code.")

    raw_bytes, inspection, saved_name, image_url = await process_optional_image(image, settings, store)

    title_clean = property_title.strip() or "Subject Property"
    location_clean = location.strip() or "India"

    user_prompt = (
        f"Property Title: {title_clean}\n"
        f"Location: {location_clean}\n"
        f"Property Type: {property_type}\n"
        f"Built-up Area: {area_sqft} sq.ft\n"
        f"Age: {age_years} years, Bedrooms/Units: {bedrooms}\n"
        f"Amenities: {amenities}\n"
        f"Output Currency: {currency}\n"
        f"Additional Notes: {notes.strip() or 'None'}\n"
        f"Optional Property Photo Diagnostics: valid={inspection.valid}, {inspection.notes}"
    )

    result = llm.run_structured(
        module="valuation",
        schema_model=ValuationResponse,
        system_prompt=VALUATION_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        fallback_fn=lambda meta: demo_valuation_response(
            property_title=title_clean,
            location=location_clean,
            property_type=property_type,
            area_sqft=area_sqft,
            age_years=age_years,
            bedrooms=bedrooms,
            amenities=amenities,
            currency=currency,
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
        module="valuation",
        title=f"Valuation: {title_clean} ({location_clean})",
        summary=result.executive_summary,
        analysis_mode=result.metadata.analysis_mode,
        created_at=result.metadata.created_at,
        payload=result.model_dump(),
        image_url=image_url,
    )
    return result
