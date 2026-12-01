"""FastAPI application entry point for ConstructAI Multimodal Construction Intelligence Platform."""

import os
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from ai_service import (
    DEFAULT_MODEL,
    advise_weather,
    analyze_safety,
    assist_daily_site,
    chat_construction,
    detect_crack,
    evaluate_property,
    is_groq_configured,
    plan_project,
    query_knowledge_base,
)
from file_parser import encode_upload_image, extract_document_text
from schemas import (
    ChatbotRequest,
    ChatbotResponse,
    CrackDetectionResponse,
    HealthResponse,
    KnowledgeRequest,
    KnowledgeResponse,
    ProjectPlannerRequest,
    ProjectPlannerResponse,
    SafetyMonitorResponse,
    SiteAssistantRequest,
    SiteAssistantResponse,
    ValuationRequest,
    ValuationResponse,
    WeatherAdvisorRequest,
    WeatherAdvisorResponse,
)

load_dotenv()

app = FastAPI(
    title="ConstructAI API",
    description="AI-Powered Multimodal Construction Intelligence Platform",
    version="1.0.0",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Return service status, active LLM model, and available modules."""
    return HealthResponse(
        status="online",
        groq_configured=is_groq_configured(),
        model=os.getenv("GROQ_MODEL", DEFAULT_MODEL),
        modules=[
            "safety-monitor",
            "crack-detection",
            "project-planner",
            "real-estate-valuation",
            "knowledge-base",
            "chatbot",
            "site-assistant",
            "weather-advisor",
        ],
    )


@app.post("/api/safety-monitor", response_model=SafetyMonitorResponse)
async def safety_monitor(
    text: str = Form(""),
    image: Optional[UploadFile] = File(None),
    document: Optional[UploadFile] = File(None),
) -> SafetyMonitorResponse:
    """Analyze site observation text, optional photo, and optional safety document."""
    if not text.strip() and not image and not document:
        raise HTTPException(
            status_code=422,
            detail="Provide at least an observation description, a site photo, or a safety document.",
        )
    image_data = await encode_upload_image(image)
    doc_info = await extract_document_text(document)
    return analyze_safety(text.strip() or "General site safety inspection", image_data, doc_info)


@app.post("/api/crack-detection", response_model=CrackDetectionResponse)
async def crack_detection(
    text: str = Form(""),
    image: Optional[UploadFile] = File(None),
) -> CrackDetectionResponse:
    """Diagnose structural crack type, severity, causes, and repair actions."""
    if not text.strip() and not image:
        raise HTTPException(
            status_code=422,
            detail="Provide a crack description or upload a crack close-up image.",
        )
    image_data = await encode_upload_image(image)
    return detect_crack(text.strip() or "Visual crack inspection from uploaded photo", image_data)


@app.post("/api/project-planner", response_model=ProjectPlannerResponse)
async def project_planner(req: ProjectPlannerRequest) -> ProjectPlannerResponse:
    """Generate materials BOQ, INR cost estimate, schedule, and architectural visualization."""
    return plan_project(req)


@app.post("/api/real-estate-valuation", response_model=ValuationResponse)
async def real_estate_valuation(request: Request) -> ValuationResponse:
    """Estimate Indian real estate market value, rental yield, and ROI (supports JSON or FormData)."""
    content_type = (request.headers.get("content-type") or "").lower()
    if "application/json" in content_type:
        body = await request.json()
    else:
        form = await request.form()
        body = dict(form)

    try:
        parsed = ValuationRequest(
            location=str(body.get("location", "")).strip(),
            area=float(body.get("area", 0)),
            property_type=str(body.get("property_type") or "Residential"),
            building_age=int(body.get("building_age") or 0),
            amenities=str(body.get("amenities") or ""),
        )
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Invalid valuation input: {exc}") from exc

    return evaluate_property(parsed)


@app.post("/api/knowledge-base", response_model=KnowledgeResponse)
async def knowledge_base(req: KnowledgeRequest) -> KnowledgeResponse:
    """Provide structured engineering guidance or generate formal construction SOP documents."""
    return query_knowledge_base(req)


@app.post("/api/chatbot", response_model=ChatbotResponse)
async def chatbot(req: ChatbotRequest) -> ChatbotResponse:
    """Handle construction domain conversational queries."""
    return chat_construction(req)


@app.post("/api/site-assistant", response_model=SiteAssistantResponse)
async def site_assistant(req: SiteAssistantRequest) -> SiteAssistantResponse:
    """Generate a daily site execution plan with tasks, materials, safety checks, and alerts."""
    return assist_daily_site(req)


@app.post("/api/weather-advisor", response_model=WeatherAdvisorResponse)
async def weather_advisor(req: WeatherAdvisorRequest) -> WeatherAdvisorResponse:
    """Assess weather conditions and issue GO / PROCEED WITH CAUTION / NO-GO advisories."""
    return advise_weather(req)
