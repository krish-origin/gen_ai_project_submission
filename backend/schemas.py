"""Pydantic data contracts for ConstructAI API requests and responses."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Health and capability status returned by /api/health."""

    status: str = "online"
    service: str = "ConstructAI Multimodal Intelligence API"
    version: str = "1.0.0"
    groq_configured: bool
    model: str
    modules: List[str]


class SafetyMonitorResponse(BaseModel):
    """Structured safety hazard and compliance report."""

    risk_level: Literal["Low", "Medium", "High", "Critical"] = "Medium"
    summary: str
    hazards: List[str] = Field(default_factory=list)
    missing_ppe: List[str] = Field(default_factory=list)
    osha_standards: List[str] = Field(default_factory=list)
    corrective_actions: List[str] = Field(default_factory=list)
    document_insights: Optional[str] = None
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""


class CrackDetectionResponse(BaseModel):
    """Structured structural crack diagnosis output."""

    crack_type: str = "Hairline"
    severity: Literal["Minor", "Moderate", "Severe", "Critical"] = "Moderate"
    engineering_summary: str
    probable_causes: List[str] = Field(default_factory=list)
    potential_risks: List[str] = Field(default_factory=list)
    recommended_repairs: List[str] = Field(default_factory=list)
    preventive_measures: List[str] = Field(default_factory=list)
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""


class MaterialEstimate(BaseModel):
    """Estimated material quantities for construction planning."""

    cement_bags: int = 0
    sand_tons: float = 0.0
    aggregate_tons: float = 0.0
    steel_kg: int = 0
    concrete_volume_m3: float = 0.0
    bricks_units: int = 0


class CostBreakdownINR(BaseModel):
    """Approximate Indian Rupee (INR) cost breakdown."""

    materials: int = 0
    labour: int = 0
    finishing: int = 0
    contingency: int = 0
    total: int = 0
    currency: str = "INR"


class SchedulePhase(BaseModel):
    """Phase-wise construction schedule item."""

    phase: str
    duration: str
    tasks: List[str] = Field(default_factory=list)


class ProjectVisualization(BaseModel):
    """AI architectural visualization metadata and fallback blueprint."""

    prompt: str
    image_url: str
    fallback_svg: str
    source: str = "pollinations-flux"


class ProjectPlannerRequest(BaseModel):
    """Input payload for project planning."""

    description: str = Field(..., min_length=3)
    plot_size: Optional[str] = None
    construction_type: Optional[str] = "Residential RCC"
    location: Optional[str] = "Bengaluru"
    floors: Optional[int] = 1


class ProjectPlannerResponse(BaseModel):
    """Unified construction project plan response."""

    project_title: str
    summary: str
    materials: MaterialEstimate
    cost_breakdown_inr: CostBreakdownINR
    schedule: List[SchedulePhase] = Field(default_factory=list)
    visualization: ProjectVisualization
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""


class ValueRangeINR(BaseModel):
    """Minimum and maximum valuation band in INR."""

    min: int = 0
    max: int = 0


class ValuationRequest(BaseModel):
    """Input payload for Indian real estate valuation."""

    location: str = Field(..., min_length=2)
    area: float = Field(..., gt=0)
    property_type: str = "Residential"
    building_age: int = Field(0, ge=0)
    amenities: str = ""


class ValuationResponse(BaseModel):
    """Structured Indian market valuation insights."""

    estimated_value_inr: int
    value_range_inr: ValueRangeINR
    price_per_sqft_inr: int
    monthly_rental_inr: int
    annual_rental_yield_pct: float
    roi_5yr_outlook_pct: float
    appreciation_trend: str
    key_drivers: List[str] = Field(default_factory=list)
    risk_factors: List[str] = Field(default_factory=list)
    valuation_summary: str
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""


class KnowledgeRequest(BaseModel):
    """Input payload for Construction Knowledge Assistant & Doc Gen."""

    category: Literal["safety", "technique", "doc_gen"] = "safety"
    query: str = Field(..., min_length=3)


class KnowledgeResponse(BaseModel):
    """Structured construction knowledge & document generation output."""

    category: str
    title: str
    summary: str
    key_points: List[str] = Field(default_factory=list)
    procedures: List[str] = Field(default_factory=list)
    standards_referenced: List[str] = Field(default_factory=list)
    document_markdown: str
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""


class ChatMessageItem(BaseModel):
    """Single message turn in optional chat history."""

    role: Literal["user", "assistant"]
    content: str


class ChatbotRequest(BaseModel):
    """Input payload for Construction Chatbot."""

    query: str = Field(..., min_length=1)
    history: List[ChatMessageItem] = Field(default_factory=list)


class ChatbotResponse(BaseModel):
    """Structured chatbot reply with follow-up suggestions."""

    reply: str
    action_suggestions: List[str] = Field(default_factory=list)
    references: List[str] = Field(default_factory=list)
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""


class SiteAssistantRequest(BaseModel):
    """Input payload for Daily Site Assistant."""

    activity: str = Field(..., min_length=2)
    labour_count: int = Field(10, ge=1, le=2000)
    site_condition: str = "Normal"
    notes: Optional[str] = ""


class SiteAssistantResponse(BaseModel):
    """Structured daily execution plan."""

    shift_summary: str
    tasks: List[str] = Field(default_factory=list)
    materials_equipment: List[str] = Field(default_factory=list)
    safety_checks: List[str] = Field(default_factory=list)
    risk_alerts: List[str] = Field(default_factory=list)
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""


class WeatherAdvisorRequest(BaseModel):
    """Input payload for Weather-Aware Construction Advisory."""

    activity: str = Field(..., min_length=2)
    weather: str = Field(..., min_length=2)
    temperature_c: Optional[float] = None
    wind_kmh: Optional[float] = None


class WeatherAdvisorResponse(BaseModel):
    """Structured GO / NO-GO weather advisory."""

    decision: Literal["GO", "PROCEED WITH CAUTION", "NO-GO"] = "PROCEED WITH CAUTION"
    headline: str
    rationale: str
    hazards: List[str] = Field(default_factory=list)
    precautions: List[str] = Field(default_factory=list)
    alternative_windows: List[str] = Field(default_factory=list)
    ai_mode: Literal["live", "demo"] = "demo"
    model_used: str = ""
