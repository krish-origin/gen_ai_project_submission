from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field, field_validator

CurrencyCode = Literal["INR", "USD", "EUR", "GBP", "AED"]
SeverityLevel = Literal["low", "medium", "high", "critical", "none"]
AnalysisMode = Literal["live_gemini", "live_openai", "demo_fallback"]


CURRENCY_META: dict[str, dict[str, Any]] = {
    "INR": {"symbol": "₹", "rate_from_inr": 1.0, "label": "Indian Rupee (₹)"},
    "USD": {"symbol": "$", "rate_from_inr": 0.012, "label": "US Dollar ($)"},
    "EUR": {"symbol": "€", "rate_from_inr": 0.011, "label": "Euro (€)"},
    "GBP": {"symbol": "£", "rate_from_inr": 0.0095, "label": "British Pound (£)"},
    "AED": {"symbol": "AED ", "rate_from_inr": 0.044, "label": "UAE Dirham (AED)"},
}


class AnalysisMetadata(BaseModel):
    record_id: str = Field(default_factory=lambda: str(uuid4()))
    module: Literal[
        "safety",
        "cracks",
        "planning",
        "valuation",
        "daily_advisory",
        "knowledge",
    ]
    analysis_mode: AnalysisMode = "demo_fallback"
    provider_used: str = "demo"
    model_used: str = "deterministic-construction-v1"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    image_filename: Optional[str] = None
    image_url: Optional[str] = None
    warnings: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 1. Construction Site Safety Monitoring
# ---------------------------------------------------------------------------
class PPEComplianceItem(BaseModel):
    item: str
    status: Literal["compliant", "non_compliant", "partially_visible", "not_applicable"]
    details: str


class SafetyHazard(BaseModel):
    hazard_type: str
    severity: SeverityLevel
    location_in_scene: str
    description: str
    corrective_action: str
    standard_reference: str = "OSHA 1926 / IS 3696"


class ImageQualityAssessment(BaseModel):
    is_valid_construction_image: bool = True
    quality_status: Literal["clear", "low_resolution", "incomplete_view", "unrelated_or_unusable", "no_image"] = "clear"
    confidence_score: int = Field(ge=0, le=100, default=85)
    notes: str = ""


class SafetyAnalysisResponse(BaseModel):
    metadata: AnalysisMetadata
    image_quality: ImageQualityAssessment
    overall_risk_level: SeverityLevel
    safety_score: int = Field(ge=0, le=100)
    summary: str
    ppe_compliance: list[PPEComplianceItem] = Field(default_factory=list)
    hazards_detected: list[SafetyHazard] = Field(default_factory=list)
    immediate_actions: list[str] = Field(default_factory=list)
    compliant_observations: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 2. Structural Crack Detection and Analysis
# ---------------------------------------------------------------------------
class CrackFinding(BaseModel):
    crack_type: str
    orientation: Literal["vertical", "horizontal", "diagonal", "stepped", "hairline_map", "unknown"]
    severity: SeverityLevel
    estimated_width_mm: str
    probable_causes: list[str] = Field(default_factory=list)
    corrective_actions: list[str] = Field(default_factory=list)
    monitoring_advice: str


class CrackAnalysisResponse(BaseModel):
    metadata: AnalysisMetadata
    image_quality: ImageQualityAssessment
    crack_detected: bool
    structural_urgency: Literal["routine_maintenance", "monitor_closely", "engineer_inspection_recommended", "immediate_evacuation_and_shoring", "inconclusive"]
    overall_severity: SeverityLevel
    confidence_score: int = Field(ge=0, le=100)
    structural_element: str
    summary: str
    findings: list[CrackFinding] = Field(default_factory=list)
    recommended_tests: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 3. Construction Project Planning & Architectural Visualization
# ---------------------------------------------------------------------------
class PlanningRequest(BaseModel):
    project_name: str = Field(min_length=2, max_length=120)
    project_type: Literal["residential_house", "apartment_building", "commercial_office", "warehouse_industrial", "renovation"] = "residential_house"
    built_up_area_sqft: float = Field(gt=50, le=5_000_000)
    floors: int = Field(ge=1, le=100, default=2)
    quality_tier: Literal["economy", "standard", "premium", "luxury"] = "standard"
    location: str = Field(min_length=2, max_length=120, default="Bengaluru, India")
    currency: CurrencyCode = "INR"
    soil_type: Literal["hard_rock", "firm_clay", "sandy_loam", "black_cotton_expansive", "unknown"] = "firm_clay"
    special_requirements: str = Field(default="", max_length=1000)

    @field_validator("project_name", "location")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned


class MaterialEstimateItem(BaseModel):
    material: str
    quantity: float
    unit: str
    estimated_cost: float
    specification: str


class CostBreakdownItem(BaseModel):
    category: str
    amount: float
    percentage: float


class SchedulePhase(BaseModel):
    phase_number: int
    phase_name: str
    start_week: int
    duration_weeks: int
    dependencies: list[str] = Field(default_factory=list)
    key_deliverables: list[str] = Field(default_factory=list)
    crew_size: int


class ArchitecturalRoom(BaseModel):
    name: str
    floor: int
    x_pct: float
    y_pct: float
    w_pct: float
    h_pct: float
    area_sqft: float
    color: str


class ArchitecturalVisualization(BaseModel):
    architectural_style: str
    design_concept: str
    dimensions_label: str
    rooms: list[ArchitecturalRoom] = Field(default_factory=list)
    elevation_notes: list[str] = Field(default_factory=list)
    sustainability_features: list[str] = Field(default_factory=list)


class PlanningResponse(BaseModel):
    metadata: AnalysisMetadata
    project_name: str
    currency: CurrencyCode
    currency_symbol: str
    total_estimated_cost: float
    cost_per_sqft: float
    total_duration_weeks: int
    executive_summary: str
    materials_boq: list[MaterialEstimateItem] = Field(default_factory=list)
    cost_breakdown: list[CostBreakdownItem] = Field(default_factory=list)
    schedule_phases: list[SchedulePhase] = Field(default_factory=list)
    architectural_visualization: ArchitecturalVisualization
    risk_mitigation_notes: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 4. Real Estate Valuation
# ---------------------------------------------------------------------------
class ValuationFactor(BaseModel):
    factor: str
    impact: Literal["positive", "neutral", "negative"]
    weight_pct: float
    rationale: str


class ValuationResponse(BaseModel):
    metadata: AnalysisMetadata
    property_title: str
    location: str
    currency: CurrencyCode
    currency_symbol: str
    estimated_value: float
    value_range_low: float
    value_range_high: float
    price_per_sqft: float
    annual_appreciation_pct: float
    estimated_monthly_rent: float
    rental_yield_pct: float
    condition_grade: Literal["A - Excellent", "B - Good", "C - Average", "D - Needs Renovation", "Unverified"]
    executive_summary: str
    valuation_factors: list[ValuationFactor] = Field(default_factory=list)
    value_enhancement_tips: list[str] = Field(default_factory=list)
    comparable_notes: str


# ---------------------------------------------------------------------------
# 5. Daily Site Assistance & Weather-Aware Advisory
# ---------------------------------------------------------------------------
class WeatherSnapshot(BaseModel):
    location: str
    source: Literal["open_meteo_live", "manual_input", "simulated_fallback"]
    temperature_c: float
    humidity_pct: float
    wind_speed_kmh: float
    precipitation_mm: float
    condition_summary: str


class WorkabilityItem(BaseModel):
    activity: str
    status: Literal["optimal", "proceed_with_caution", "delay_recommended", "halt_unsafe"]
    guidance: str


class DailyAdvisoryRequest(BaseModel):
    location: str = Field(min_length=2, max_length=120, default="Mumbai, India")
    planned_activities: list[str] = Field(default_factory=lambda: ["Concrete Pouring", "Masonry & Plastering", "Crane Lifting", "Exterior Painting"])
    crew_count: int = Field(ge=1, le=5000, default=25)
    site_notes: str = Field(default="", max_length=1000)
    use_live_weather: bool = True
    manual_temperature_c: Optional[float] = Field(default=None, ge=-40, le=60)
    manual_humidity_pct: Optional[float] = Field(default=None, ge=0, le=100)
    manual_wind_kmh: Optional[float] = Field(default=None, ge=0, le=250)
    manual_precipitation_mm: Optional[float] = Field(default=None, ge=0, le=500)


class DailyAdvisoryResponse(BaseModel):
    metadata: AnalysisMetadata
    weather: WeatherSnapshot
    overall_site_readiness: Literal["green_optimal", "amber_caution", "red_restricted"]
    executive_brief: str
    activity_workability: list[WorkabilityItem] = Field(default_factory=list)
    toolbox_talk_topic: str
    toolbox_talk_points: list[str] = Field(default_factory=list)
    daily_checklist: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 6. Construction Knowledge Assistance
# ---------------------------------------------------------------------------
class KnowledgeResponse(BaseModel):
    metadata: AnalysisMetadata
    question: str
    topic_category: str
    direct_answer: str
    technical_specifications: list[str] = Field(default_factory=list)
    referenced_standards: list[str] = Field(default_factory=list)
    step_by_step_guidance: list[str] = Field(default_factory=list)
    common_pitfalls: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# History & System
# ---------------------------------------------------------------------------
class StoredRecordSummary(BaseModel):
    record_id: str
    module: str
    title: str
    summary: str
    analysis_mode: str
    created_at: str
    image_url: Optional[str] = None
    payload: dict[str, Any]
