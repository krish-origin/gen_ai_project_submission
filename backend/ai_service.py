"""Centralized multimodal AI reasoning layer with strict schema validation and demo fallbacks."""

import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple, Type, TypeVar
from urllib.parse import quote

from dotenv import load_dotenv
from groq import Groq
from pydantic import BaseModel

from schemas import (
    ChatbotRequest,
    ChatbotResponse,
    CostBreakdownINR,
    CrackDetectionResponse,
    KnowledgeRequest,
    KnowledgeResponse,
    MaterialEstimate,
    ProjectPlannerRequest,
    ProjectPlannerResponse,
    ProjectVisualization,
    SafetyMonitorResponse,
    SchedulePhase,
    SiteAssistantRequest,
    SiteAssistantResponse,
    ValuationRequest,
    ValuationResponse,
    ValueRangeINR,
    WeatherAdvisorRequest,
    WeatherAdvisorResponse,
)

load_dotenv()

T = TypeVar("T", bound=BaseModel)

DEFAULT_MODEL = os.getenv("GROQ_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct")
POLLINATIONS_BASE = os.getenv("POLLINATIONS_BASE_URL", "https://image.pollinations.ai/prompt")

SYSTEM_PROMPT = """You are ConstructAI, an expert Construction Engineering, Site Safety, Structural Diagnostics, Indian Real Estate Valuation, and Project Planning AI.
Rules:
1. Always respond ONLY with a valid JSON object matching the exact schema requested by the active feature. Do not include markdown fences or commentary outside JSON.
2. All cost and valuation figures MUST be in Indian Rupees (INR / ₹) with realistic Indian construction and real-estate market assumptions.
3. Provide actionable, concise, engineering-grade outputs suitable for site engineers, contractors, and project managers.
4. Never return null for list fields; return empty arrays [] if nothing applies.
"""


def get_groq_client() -> Optional[Groq]:
    """Return an initialized Groq client if GROQ_API_KEY is configured."""
    api_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if not api_key:
        return None
    return Groq(api_key=api_key)


def is_groq_configured() -> bool:
    """Check whether GROQ_API_KEY is present and non-empty."""
    return bool((os.getenv("GROQ_API_KEY") or "").strip())


def _extract_json_dict(raw_text: str) -> Dict[str, Any]:
    """Parse JSON from LLM output, stripping optional markdown code fences."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if match:
            return json.loads(match.group(0))
        raise


def _invoke_groq_json(
    feature_name: str,
    schema_hint: str,
    user_payload: Dict[str, Any],
    image_data: Optional[Tuple[str, str]] = None,
    chat_history: Optional[List[Dict[str, str]]] = None,
) -> Optional[Dict[str, Any]]:
    """Call Groq LLaMA 4 Scout and return parsed JSON dict, or None if unavailable/failed."""
    client = get_groq_client()
    if client is None:
        return None

    model = os.getenv("GROQ_MODEL", DEFAULT_MODEL)
    prompt_lines = [
        f"ACTIVATE FEATURE: {feature_name}",
        f"REQUIRED JSON SCHEMA:\n{schema_hint}",
        "INPUT DATA:",
    ]
    for key, val in user_payload.items():
        if val is not None and val != "":
            prompt_lines.append(f"{key}: {val}")

    user_content: List[Dict[str, Any]] = [{"type": "text", "text": "\n".join(prompt_lines)}]
    if image_data is not None:
        mime_type, b64_str = image_data
        user_content.append(
            {
                "type": "image_url",
                "image_url": {"url": f"data:{mime_type};base64,{b64_str}"},
            }
        )

    messages: List[Dict[str, Any]] = [{"role": "system", "content": SYSTEM_PROMPT}]
    if chat_history:
        for msg in chat_history[-6:]:
            messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": user_content})

    try:
        completion = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.2,
            max_tokens=1800,
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content or "{}"
        return _extract_json_dict(content)
    except Exception:
        return None


def _validate_or_fallback(
    model_cls: Type[T],
    ai_dict: Optional[Dict[str, Any]],
    fallback_obj: T,
) -> T:
    """Validate AI output against Pydantic schema or return guaranteed safe fallback."""
    if ai_dict is None:
        return fallback_obj
    try:
        merged = {**fallback_obj.model_dump(), **ai_dict}
        merged["ai_mode"] = "live"
        merged["model_used"] = os.getenv("GROQ_MODEL", DEFAULT_MODEL)
        return model_cls.model_validate(merged)
    except Exception:
        return fallback_obj


# ---------------------------------------------------------------------------
# Feature 1: Safety Image & Log Analysis
# ---------------------------------------------------------------------------

def analyze_safety(
    text: str,
    image_data: Optional[Tuple[str, str]] = None,
    doc_info: Optional[Tuple[str, str]] = None,
) -> SafetyMonitorResponse:
    """Analyze site safety observations, optional site photo, and optional safety document."""
    doc_name, doc_text = doc_info if doc_info else (None, None)
    schema_hint = """{
  "risk_level": "Low" | "Medium" | "High" | "Critical",
  "summary": "string concise assessment",
  "hazards": ["string"],
  "missing_ppe": ["string"],
  "osha_standards": ["string"],
  "corrective_actions": ["string"],
  "document_insights": "string or null"
}"""
    payload = {
        "observation_text": text,
        "image_attached": bool(image_data),
        "document_name": doc_name,
        "document_excerpt": doc_text[:2500] if doc_text else None,
    }
    ai_dict = _invoke_groq_json(
        "FEATURE 1 - AI CONSTRUCTION SITE SAFETY MONITOR",
        schema_hint,
        payload,
        image_data=image_data,
    )

    lower = f"{text} {doc_text or ''}".lower()
    hazards: List[str] = []
    missing_ppe: List[str] = []
    osha: List[str] = ["OSHA 1926.20 - General Safety and Health Provisions"]
    actions: List[str] = []
    risk = "Medium"

    if any(w in lower for w in ("scaffold", "height", "edge", "roof", "harness", "fall", "ladder")):
        risk = "Critical" if "without harness" in lower or "no harness" in lower else "High"
        hazards.append("Unprotected work at height / fall hazard near elevated edge or scaffolding")
        missing_ppe.append("Full-body safety harness with double lanyard & anchor point")
        osha.append("OSHA 1926.501 - Duty to Have Fall Protection (6 ft rule)")
        osha.append("OSHA 1926.451 - Scaffolding Guardrails & Toeboards")
        actions.append("Halt elevated work until 100% tie-off fall arrest and mid/top guardrails are verified")

    if any(w in lower for w in ("helmet", "hard hat", "ppe", "vest", "boots", "gloves", "no ppe")):
        if risk == "Medium":
            risk = "High"
        hazards.append("Non-compliance with mandatory personal protective equipment zones")
        missing_ppe.extend(["IS 2925 / ANSI Z89.1 Hard Hat", "High-visibility reflective vest", "Steel-toe safety boots"])
        osha.append("OSHA 1926.100 - Head Protection & 1926.28 PPE Enforcement")
        actions.append("Issue immediate PPE toolbox talk and restrict site entry without verified gear")

    if any(w in lower for w in ("wire", "electric", "cable", "spark", "water", "wet", "trench", "excavat")):
        risk = "High"
        hazards.append("Electrical / wet-surface shock or trench collapse exposure")
        osha.append("OSHA 1926.404 - GFCI Electrical Protection / 1926.651 Trenching")
        actions.append("Isolate exposed conductors with GFCI protection and inspect trench shoring")

    if not hazards:
        hazards = [
            "Active material handling zone with potential struck-by / trip hazards",
            "Unverified housekeeping along primary worker access walkways",
        ]
    if not missing_ppe:
        missing_ppe = [
            "High-visibility safety vest (Class 2)",
            "Cut-resistant gloves & safety eyewear",
        ]
    if not actions:
        actions = [
            "Conduct pre-shift JSA (Job Safety Analysis) briefing with crew supervisor",
            "Barricade active work perimeter and verify clear emergency egress paths",
            "Log inspection sign-off in daily EHS register",
        ]

    doc_insight = None
    if doc_name:
        preview = (doc_text or "").strip().splitlines()[0][:160] if doc_text else "No readable text found"
        doc_insight = f"Parsed '{doc_name}' ({len(doc_text or '')} chars). Key excerpt: {preview}"

    fallback = SafetyMonitorResponse(
        risk_level=risk,
        summary=(
            f"Safety assessment completed for site observation"
            f"{' with uploaded site photo' if image_data else ''}"
            f"{f' and document ({doc_name})' if doc_name else ''}. "
            f"Overall site risk classified as {risk}."
        ),
        hazards=hazards,
        missing_ppe=list(dict.fromkeys(missing_ppe)),
        osha_standards=list(dict.fromkeys(osha)),
        corrective_actions=actions,
        document_insights=doc_insight,
        ai_mode="demo",
        model_used="constructai-safety-fallback",
    )
    return _validate_or_fallback(SafetyMonitorResponse, ai_dict, fallback)


# ---------------------------------------------------------------------------
# Feature 2: Structural Crack Detection
# ---------------------------------------------------------------------------

def detect_crack(text: str, image_data: Optional[Tuple[str, str]] = None) -> CrackDetectionResponse:
    """Assess structural crack geometry, severity, causes, and repair recommendations."""
    schema_hint = """{
  "crack_type": "string (e.g. Hairline, Vertical, Diagonal, Structural, Shear, Settlement)",
  "severity": "Minor" | "Moderate" | "Severe" | "Critical",
  "engineering_summary": "string",
  "probable_causes": ["string"],
  "potential_risks": ["string"],
  "recommended_repairs": ["string"],
  "preventive_measures": ["string"]
}"""
    ai_dict = _invoke_groq_json(
        "FEATURE 2 - STRUCTURAL CRACK DIAGNOSIS",
        schema_hint,
        {"description": text, "image_attached": bool(image_data)},
        image_data=image_data,
    )

    lower = text.lower()
    if any(w in lower for w in ("diagonal", "45", "shear", "beam", "column", "wide", "deep", "spalling", "rebar")):
        crack_type = "Diagonal / Shear Structural"
        severity = "Severe"
        causes = [
            "Differential foundation settlement or excessive shear stress near beam-column joint",
            "Thermal expansion/contraction exceeding reinforcement capacity",
        ]
        risks = [
            "Progressive loss of load-carrying capacity if width exceeds 1.5 mm",
            "Moisture ingress leading to rebar corrosion and concrete spalling",
        ]
        repairs = [
            "Install crack tell-tale gauges to monitor active movement over 14 days",
            "Perform low-pressure epoxy resin injection (ASTM C881) after structural engineer sign-off",
            "Apply carbon fiber reinforced polymer (CFRP) wrapping if shear capacity is compromised",
        ]
    elif any(w in lower for w in ("plaster", "hairline", "shrinkage", "paint", "surface", "crazing")):
        crack_type = "Hairline Plastic Shrinkage"
        severity = "Minor"
        causes = [
            "Rapid moisture loss during plaster curing or high ambient temperature",
            "Excess water-cement ratio in non-structural surface mortar",
        ]
        risks = [
            "Minimal structural impact; localized dampness or paint flaking if unsealed",
        ]
        repairs = [
            "V-groove clean the crack and fill with elastomeric acrylic crack filler",
            "Re-coat with breathable waterproof exterior primer",
        ]
    else:
        crack_type = "Vertical / Flexural Masonry"
        severity = "Moderate"
        causes = [
            "Thermal movement at masonry-RCC interface or localized overload",
            "Insufficient curing or missing chicken-mesh reinforcement at joints",
        ]
        risks = [
            "Water seepage during monsoon leading to efflorescence and plaster delamination",
            "Potential propagation under cyclic thermal or seismic loads",
        ]
        repairs = [
            "Chase crack to 6-10 mm depth and seal with polymer-modified cementitious mortar",
            "Install fiberglass mesh tape across masonry-column junctions before replastering",
        ]

    fallback = CrackDetectionResponse(
        crack_type=crack_type,
        severity=severity,
        engineering_summary=(
            f"Preliminary diagnostic indicates a {severity.lower()}-severity {crack_type.lower()} pattern"
            f"{' based on uploaded close-up and field notes' if image_data else ' based on field description'}. "
            "Confirm crack width with a feeler gauge prior to structural remediation."
        ),
        probable_causes=causes,
        potential_risks=risks,
        recommended_repairs=repairs,
        preventive_measures=[
            "Maintain adequate 7-14 day wet curing on all fresh concrete and plaster pours",
            "Provide proper expansion/control joints and galvanized chicken mesh at dissimilar material junctions",
            "Ensure positive surface drainage away from foundation perimeter",
        ],
        ai_mode="demo",
        model_used="constructai-crack-fallback",
    )
    return _validate_or_fallback(CrackDetectionResponse, ai_dict, fallback)


# ---------------------------------------------------------------------------
# Feature 3: Construction Project Planner + Pollinations Flux Visualization
# ---------------------------------------------------------------------------

def _parse_area_sqft(req: ProjectPlannerRequest) -> float:
    """Extract approximate built-up area in sq ft from description or plot_size."""
    combined = f"{req.plot_size or ''} {req.description}".lower()
    dim_match = re.search(r"(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)", combined)
    if dim_match:
        area = float(dim_match.group(1)) * float(dim_match.group(2))
        floors = req.floors or 1
        return max(area * floors, 150.0)
    sqft_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:sq\s*ft|sqft|sft)", combined)
    if sqft_match:
        return max(float(sqft_match.group(1)) * (req.floors or 1), 150.0)
    return 1200.0 * (req.floors or 1)


def _build_blueprint_svg(title: str, area_sqft: float, location: str, cost_total: int) -> str:
    """Generate a crisp ClickHouse-styled architectural schematic SVG fallback."""
    safe_title = re.sub(r"[<>&\"']", "", title)[:44]
    safe_loc = re.sub(r"[<>&\"']", "", location)[:28]
    cost_lakhs = f"INR {cost_total / 100000:.2f} Lakhs"
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 460" width="100%" height="100%">
  <rect width="800" height="460" fill="#0a0a0a"/>
  <defs>
    <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1a1a1a" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="460" fill="url(#grid)"/>
  <rect x="28" y="28" width="744" height="404" rx="8" fill="#121212" stroke="#2a2a2a" stroke-width="1.5"/>
  <text x="52" y="64" fill="#faff69" font-family="monospace" font-size="13" font-weight="700">CONSTRUCTAI // ARCHITECTURAL SCHEMATIC FALLBACK</text>
  <text x="52" y="92" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="700">{safe_title}</text>
  <text x="52" y="116" fill="#888888" font-family="monospace" font-size="12">LOCATION: {safe_loc} | AREA: {int(area_sqft)} SQ.FT | ESTIMATE: {cost_lakhs}</text>
  <g transform="translate(80,145)">
    <rect x="0" y="0" width="380" height="230" fill="#1a1a1a" stroke="#faff69" stroke-width="2"/>
    <rect x="16" y="16" width="165" height="110" fill="none" stroke="#3a3a3a" stroke-width="1.5"/>
    <text x="28" y="42" fill="#cccccc" font-family="monospace" font-size="12">LIVING / HALL</text>
    <rect x="195" y="16" width="169" height="110" fill="none" stroke="#3a3a3a" stroke-width="1.5"/>
    <text x="208" y="42" fill="#cccccc" font-family="monospace" font-size="12">MASTER BAY</text>
    <rect x="16" y="138" width="110" height="76" fill="none" stroke="#3a3a3a" stroke-width="1.5"/>
    <text x="28" y="165" fill="#cccccc" font-family="monospace" font-size="11">UTILITY</text>
    <rect x="138" y="138" width="226" height="76" fill="none" stroke="#3a3a3a" stroke-width="1.5"/>
    <text x="150" y="165" fill="#cccccc" font-family="monospace" font-size="11">STRUCTURAL CORE / STAIR</text>
    <line x1="0" y1="248" x2="380" y2="248" stroke="#faff69" stroke-width="1"/>
    <text x="145" y="264" fill="#faff69" font-family="monospace" font-size="11">SPAN AXIS: {int(area_sqft)} SQ.FT</text>
  </g>
  <g transform="translate(500,145)">
    <rect x="0" y="0" width="240" height="230" rx="6" fill="#1a1a1a" stroke="#2a2a2a"/>
    <polygon points="120,24 212,72 120,120 28,72" fill="#242424" stroke="#faff69" stroke-width="1.5"/>
    <polygon points="28,72 120,120 120,196 28,148" fill="#161616" stroke="#3a3a3a"/>
    <polygon points="212,72 120,120 120,196 212,148" fill="#1e1e1e" stroke="#3a3a3a"/>
    <text x="24" y="216" fill="#888888" font-family="monospace" font-size="11">ISOMETRIC MASSING PREVIEW</text>
  </g>
</svg>'''


def plan_project(req: ProjectPlannerRequest) -> ProjectPlannerResponse:
    """Generate materials, INR cost breakdown, phase schedule, and Pollinations Flux preview."""
    area_sqft = _parse_area_sqft(req)
    location = req.location or "Bengaluru"
    ctype = req.construction_type or "Residential RCC"

    schema_hint = """{
  "project_title": "string",
  "summary": "string",
  "materials": {
    "cement_bags": integer,
    "sand_tons": number,
    "aggregate_tons": number,
    "steel_kg": integer,
    "concrete_volume_m3": number,
    "bricks_units": integer
  },
  "cost_breakdown_inr": {
    "materials": integer,
    "labour": integer,
    "finishing": integer,
    "contingency": integer,
    "total": integer,
    "currency": "INR"
  },
  "schedule": [
    {"phase": "string", "duration": "string", "tasks": ["string"]}
  ],
  "visual_prompt": "string architectural exterior render prompt"
}"""
    ai_dict = _invoke_groq_json(
        "FEATURE 3 - UNIFIED CONSTRUCTION PROJECT PLANNER",
        schema_hint,
        req.model_dump(),
    )

    # Thumb-rule baseline estimates (Indian RCC construction standards)
    cement_bags = max(40, int(round(area_sqft * 0.42)))
    sand_tons = round(area_sqft * 0.082, 1)
    aggregate_tons = round(area_sqft * 0.062, 1)
    steel_kg = max(400, int(round(area_sqft * 4.2)))
    concrete_m3 = round(area_sqft * 0.038, 1)
    bricks = max(1200, int(round(area_sqft * 8.5)))

    rate_per_sqft = 2150 if "commercial" in ctype.lower() else 1850
    if any(c in location.lower() for c in ("mumbai", "delhi", "bengaluru", "bangalore")):
        rate_per_sqft = int(rate_per_sqft * 1.15)
    total_cost = int(round(area_sqft * rate_per_sqft))
    mat_cost = int(round(total_cost * 0.48))
    lab_cost = int(round(total_cost * 0.27))
    fin_cost = int(round(total_cost * 0.20))
    cont_cost = total_cost - (mat_cost + lab_cost + fin_cost)

    title = f"{ctype} — {int(area_sqft)} sq.ft ({location})"
    visual_prompt = (
        f"Modern Indian {ctype} building architectural visualization in {location}, "
        f"{req.description}, photorealistic daylight render, clean concrete and glass elevation, 8k"
    )
    if ai_dict and isinstance(ai_dict.get("visual_prompt"), str):
        visual_prompt = ai_dict["visual_prompt"]

    encoded_prompt = quote(visual_prompt, safe="")
    pollinations_url = f"{POLLINATIONS_BASE}/{encoded_prompt}?model=flux&width=1024&height=600&nologo=true"
    svg_fallback = _build_blueprint_svg(title, area_sqft, location, total_cost)

    fallback = ProjectPlannerResponse(
        project_title=title,
        summary=(
            f"Comprehensive bill of quantities, INR budget allocation, and phased execution schedule "
            f"for {int(area_sqft)} sq.ft {ctype} project in {location}."
        ),
        materials=MaterialEstimate(
            cement_bags=cement_bags,
            sand_tons=sand_tons,
            aggregate_tons=aggregate_tons,
            steel_kg=steel_kg,
            concrete_volume_m3=concrete_m3,
            bricks_units=bricks,
        ),
        cost_breakdown_inr=CostBreakdownINR(
            materials=mat_cost,
            labour=lab_cost,
            finishing=fin_cost,
            contingency=cont_cost,
            total=total_cost,
            currency="INR",
        ),
        schedule=[
            SchedulePhase(
                phase="Phase 1: Site Prep & Substructure",
                duration="Weeks 1 - 3",
                tasks=[
                    "Site clearing, layout marking, and soil bearing verification",
                    "Excavation, PCC bed, footing rebar placement, and plinth beam casting",
                ],
            ),
            SchedulePhase(
                phase="Phase 2: RCC Superstructure",
                duration="Weeks 4 - 9",
                tasks=[
                    "Column casting, formwork shuttering, and slab reinforcement binding",
                    "Conduiting, monolithic slab pour, and 14-day curing regime",
                ],
            ),
            SchedulePhase(
                phase="Phase 3: Masonry, MEP & Finishing",
                duration="Weeks 10 - 16",
                tasks=[
                    "AAC/brick masonry, internal/external plastering, and waterproofing",
                    "Electrical wiring, plumbing pressure tests, flooring, and final paint",
                ],
            ),
        ],
        visualization=ProjectVisualization(
            prompt=visual_prompt,
            image_url=pollinations_url,
            fallback_svg=svg_fallback,
            source="pollinations-flux",
        ),
        ai_mode="demo",
        model_used="constructai-planner-fallback",
    )

    if ai_dict is None:
        return fallback

    try:
        merged = {**fallback.model_dump(), **ai_dict}
        merged["visualization"] = ProjectVisualization(
            prompt=visual_prompt,
            image_url=pollinations_url,
            fallback_svg=_build_blueprint_svg(
                merged.get("project_title", title),
                area_sqft,
                location,
                int(merged.get("cost_breakdown_inr", {}).get("total", total_cost)),
            ),
            source="pollinations-flux",
        ).model_dump()
        merged["ai_mode"] = "live"
        merged["model_used"] = os.getenv("GROQ_MODEL", DEFAULT_MODEL)
        return ProjectPlannerResponse.model_validate(merged)
    except Exception:
        return fallback


# ---------------------------------------------------------------------------
# Feature 4: Indian Real Estate Valuation Engine
# ---------------------------------------------------------------------------

def evaluate_property(req: ValuationRequest) -> ValuationResponse:
    """Estimate Indian market property value, price/sqft, rental yield, and ROI."""
    schema_hint = """{
  "estimated_value_inr": integer,
  "value_range_inr": {"min": integer, "max": integer},
  "price_per_sqft_inr": integer,
  "monthly_rental_inr": integer,
  "annual_rental_yield_pct": number,
  "roi_5yr_outlook_pct": number,
  "appreciation_trend": "string",
  "key_drivers": ["string"],
  "risk_factors": ["string"],
  "valuation_summary": "string"
}"""
    ai_dict = _invoke_groq_json(
        "FEATURE 4 - INDIAN REAL ESTATE VALUATION ENGINE",
        schema_hint,
        req.model_dump(),
    )

    loc = req.location.lower()
    base_rate = 6200
    if any(k in loc for k in ("mumbai", "bandra", "worli", "south mumbai")):
        base_rate = 24500
    elif any(k in loc for k in ("bengaluru", "bangalore", "indiranagar", "koramangala", "whitefield")):
        base_rate = 10800
    elif any(k in loc for k in ("delhi", "gurgaon", "gurugram", "noida")):
        base_rate = 11500
    elif any(k in loc for k in ("pune", "hyderabad", "chennai")):
        base_rate = 8400

    if "commercial" in req.property_type.lower():
        base_rate = int(base_rate * 1.25)
    elif "plot" in req.property_type.lower() or "land" in req.property_type.lower():
        base_rate = int(base_rate * 0.85)

    age_factor = max(0.72, 1.0 - (req.building_age * 0.012))
    amenity_list = [a.strip() for a in req.amenities.split(",") if a.strip()]
    amenity_boost = 1.0 + min(0.15, len(amenity_list) * 0.03)

    ppsf = int(round(base_rate * age_factor * amenity_boost))
    est_val = int(round(ppsf * req.area))
    yield_pct = 5.4 if "commercial" in req.property_type.lower() else 3.4
    monthly_rent = int(round((est_val * (yield_pct / 100.0)) / 12.0))

    fallback = ValuationResponse(
        estimated_value_inr=est_val,
        value_range_inr=ValueRangeINR(min=int(est_val * 0.92), max=int(est_val * 1.08)),
        price_per_sqft_inr=ppsf,
        monthly_rental_inr=monthly_rent,
        annual_rental_yield_pct=yield_pct,
        roi_5yr_outlook_pct=42.5 if "commercial" in req.property_type.lower() else 34.0,
        appreciation_trend="Steady Positive (+6.5% - 8.5% YoY)",
        key_drivers=[
            f"Micro-market demand in {req.location} for {req.property_type} assets",
            f"Usable carpet/built-up footprint of {int(req.area)} sq.ft",
            f"Amenity value uplift ({len(amenity_list)} listed amenities)" if amenity_list else "Standard urban connectivity profile",
        ],
        risk_factors=[
            f"Building depreciation adjustment applied for {req.building_age}-year structural age",
            "Circle rate / stamp duty variations and local RERA inventory supply",
        ],
        valuation_summary=(
            f"Indicative valuation for {int(req.area)} sq.ft {req.property_type} property in {req.location} "
            f"is INR {est_val:,} (@ INR {ppsf:,}/sq.ft) with projected monthly rental of INR {monthly_rent:,}."
        ),
        ai_mode="demo",
        model_used="constructai-valuation-fallback",
    )
    return _validate_or_fallback(ValuationResponse, ai_dict, fallback)


# ---------------------------------------------------------------------------
# Feature 5: Knowledge Base & Document Generator
# ---------------------------------------------------------------------------

def query_knowledge_base(req: KnowledgeRequest) -> KnowledgeResponse:
    """Provide domain engineering guidance or generate formal construction SOP/documents."""
    schema_hint = """{
  "category": "safety" | "technique" | "doc_gen",
  "title": "string",
  "summary": "string",
  "key_points": ["string"],
  "procedures": ["string"],
  "standards_referenced": ["string"],
  "document_markdown": "string full formatted markdown document or SOP"
}"""
    ai_dict = _invoke_groq_json(
        "FEATURE 5 - CONSTRUCTION KNOWLEDGE ASSISTANT & DOCUMENT GENERATOR",
        schema_hint,
        req.model_dump(),
    )

    cat_label = {
        "safety": "Site Safety Compliance Brief",
        "technique": "Construction Engineering Method Statement",
        "doc_gen": "Formal Site Engineering Document",
    }[req.category]
    title = f"{cat_label}: {req.query.strip()[:70]}"
    key_points = [
        "Verify approved structural drawings (GFC) and IS/OSHA compliance before mobilization",
        "Assign certified supervisor sign-off at each hold point and inspection milestone",
        "Maintain calibrated testing tools and traceable material batch certificates",
    ]
    procedures = [
        "1. Pre-work briefing, permit-to-work issuance, and area barricading",
        "2. Material staging, substrate inspection, and equipment readiness check",
        "3. Execution per approved method statement with continuous QA/QC checks",
        "4. Post-work curing/protection, debris clearing, and digital log archival",
    ]
    standards = ["IS 456:2000 (Plain & Reinforced Concrete)", "NBC India Part 7 (Constructional Practices & Safety)", "OSHA 29 CFR 1926"]

    doc_md = f"""# {title}

**Category:** `{req.category.upper()}`  
**Generated By:** ConstructAI Engineering Assistant  

## 1. Objective & Scope
This document addresses: **{req.query.strip()}**. It establishes standard field controls, execution sequencing, and inspection hold points.

## 2. Key Engineering Controls
{chr(10).join(f"- {p}" for p in key_points)}

## 3. Step-by-Step Execution Procedure
{chr(10).join(f"{p}" for p in procedures)}

## 4. Applicable Codes & Standards
{chr(10).join(f"- {s}" for s in standards)}

## 5. Sign-Off Checklist
| Check Item | Responsible Role | Status |
|---|---|---|
| PPE & Barricading Verified | Safety Officer | [ ] Pass |
| GFC Drawing Version Confirmed | Site Engineer | [ ] Pass |
| QA/QC Hold Point Cleared | QA Lead | [ ] Pass |
"""

    fallback = KnowledgeResponse(
        category=req.category,
        title=title,
        summary=f"Structured {req.category.replace('_', ' ')} reference and downloadable field document for '{req.query.strip()}'.",
        key_points=key_points,
        procedures=procedures,
        standards_referenced=standards,
        document_markdown=doc_md,
        ai_mode="demo",
        model_used="constructai-knowledge-fallback",
    )
    return _validate_or_fallback(KnowledgeResponse, ai_dict, fallback)


# ---------------------------------------------------------------------------
# Feature 6: Construction Chatbot
# ---------------------------------------------------------------------------

def chat_construction(req: ChatbotRequest) -> ChatbotResponse:
    """Answer construction domain questions concisely with actionable follow-ups."""
    schema_hint = """{
  "reply": "string concise technical answer",
  "action_suggestions": ["string"],
  "references": ["string"]
}"""
    history = [{"role": m.role, "content": m.content} for m in req.history]
    ai_dict = _invoke_groq_json(
        "FEATURE 6 - CONSTRUCTION TECHNICAL CHATBOT",
        schema_hint,
        {"query": req.query},
        chat_history=history,
    )

    q = req.query.lower()
    if any(w in q for w in ("m20", "m25", "concrete", "mix", "curing", "slab")):
        reply = (
            "For standard residential RCC slabs and beams, IS 456:2000 specifies M20 (1:1.5:3 nominal) or M25 design mix "
            "with a water-cement ratio <= 0.50. Maintain continuous ponding/wet curing for a minimum of 7 days (10-14 days for blended cements) "
            "and verify 28-day cube compressive strength before removing soffit props."
        )
        suggestions = ["Check slab weather feasibility", "Generate daily concreting plan", "Estimate cement & steel quantities"]
        refs = ["IS 456:2000 Cl. 6 & Cl. 13.5", "IS 10262 Concrete Mix Proportioning"]
    elif any(w in q for w in ("safety", "ppe", "scaffold", "helmet", "harness")):
        reply = (
            "At heights above 1.8m (6 ft), full-body harnesses anchored to independent lifelines plus 1.05m top guardrails "
            "and toeboards are mandatory. Pair this with IS 2925 hard hats, high-vis vests, and daily scaffold green-tag inspections."
        )
        suggestions = ["Run Safety Monitor photo check", "Generate Scaffolding SOP", "View OSHA fall protection rules"]
        refs = ["OSHA 1926.451 & 1926.501", "NBC India Part 7 Safety"]
    else:
        reply = (
            f"Regarding '{req.query.strip()}': ensure alignment with approved GFC drawings, verify material test certificates "
            "(cement 53/43 grade, Fe500D/Fe550D TMT steel), and document pre-pour / pre-masonry inspection checklists before proceeding."
        )
        suggestions = ["Ask about IS 456 concrete curing", "Generate site method statement", "Estimate project BOQ & cost"]
        refs = ["IS 456:2000", "CPWD Specifications"]

    fallback = ChatbotResponse(
        reply=reply,
        action_suggestions=suggestions,
        references=refs,
        ai_mode="demo",
        model_used="constructai-chat-fallback",
    )
    return _validate_or_fallback(ChatbotResponse, ai_dict, fallback)


# ---------------------------------------------------------------------------
# Feature 7: Daily Site Assistant
# ---------------------------------------------------------------------------

def assist_daily_site(req: SiteAssistantRequest) -> SiteAssistantResponse:
    """Convert daily activity, crew count, and site condition into an actionable shift plan."""
    schema_hint = """{
  "shift_summary": "string",
  "tasks": ["string"],
  "materials_equipment": ["string"],
  "safety_checks": ["string"],
  "risk_alerts": ["string"]
}"""
    ai_dict = _invoke_groq_json(
        "FEATURE 7 - DAILY SITE EXECUTION ASSISTANT",
        schema_hint,
        req.model_dump(),
    )

    act = req.activity.strip()
    cond = req.site_condition.strip()
    fallback = SiteAssistantResponse(
        shift_summary=f"Shift dispatch plan for {req.labour_count} crew members executing '{act}' under '{cond}' site conditions.",
        tasks=[
            f"07:30 - Pre-shift toolbox talk and zone demarcation for {act}",
            f"08:00 - Allocate {max(2, req.labour_count // 3)} skilled + {req.labour_count - max(2, req.labour_count // 3)} helper crew to primary workface",
            f"11:30 - Mid-shift quality & alignment check for {act}",
            "16:30 - Housekeeping, curing/protection cover, and daily progress log",
        ],
        materials_equipment=[
            f"Primary material staging verified for {act} (minimum 1-day buffer)",
            "Calibrated spirit level, measuring tape, and QA checklist sheets",
            "Power tools with valid ELCB/GFCI and inspected extension leads",
        ],
        safety_checks=[
            "100% Hard Hat, Safety Vest, and Steel-Toe Boot compliance",
            "Verify scaffold/formwork stability tags before crew access",
            "First-aid kit and drinking water hydration station accessible within 30m",
        ],
        risk_alerts=[
            f"Monitor '{cond}' site condition impacts on slip/trip and material handling",
            f"Coordinate crew spacing ({req.labour_count} workers) to prevent overhead/struck-by overlap",
        ],
        ai_mode="demo",
        model_used="constructai-site-fallback",
    )
    return _validate_or_fallback(SiteAssistantResponse, ai_dict, fallback)


# ---------------------------------------------------------------------------
# Feature 8: Weather-Aware Construction Advisory
# ---------------------------------------------------------------------------

def advise_weather(req: WeatherAdvisorRequest) -> WeatherAdvisorResponse:
    """Issue GO / PROCEED WITH CAUTION / NO-GO decision for weather-sensitive site work."""
    schema_hint = """{
  "decision": "GO" | "PROCEED WITH CAUTION" | "NO-GO",
  "headline": "string",
  "rationale": "string",
  "hazards": ["string"],
  "precautions": ["string"],
  "alternative_windows": ["string"]
}"""
    ai_dict = _invoke_groq_json(
        "FEATURE 8 - WEATHER-AWARE CONSTRUCTION ADVISORY",
        schema_hint,
        req.model_dump(),
    )

    w = req.weather.lower()
    act = req.activity.lower()
    if any(k in w for k in ("storm", "lightning", "heavy rain", "cyclone", "gale")) or (
        "rain" in w and any(k in act for k in ("slab", "concret", "paint", "crane", "roof", "weld", "excavat"))
    ):
        decision = "NO-GO"
        headline = f"NO-GO: Suspend {req.activity} due to {req.weather}"
        rationale = (
            f"{req.weather} conditions severely compromise concrete water-cement ratio, electrical safety, "
            "or stability of elevated/crane operations."
        )
        hazards = [
            "Severe concrete washout / segregation and honeycombing risk",
            "Electrocution and lightning strike exposure on steel reinforcement",
            "Loss of crane/scaffold stability and flooded excavation walls",
        ]
        precautions = [
            "Secure loose formwork, cover fresh concrete/cement bags with weighted tarpaulins",
            "De-energize outdoor temporary distribution boards and clear personnel to shelter",
        ]
        alt = ["Reschedule pour/lifting to confirmed 6-hour dry window", "Reassign crew to covered indoor MEP/rebar fabrication"]
    elif any(k in w for k in ("cloud", "drizzle", "wind", "humid", "hot", "heat", "fog")):
        decision = "PROCEED WITH CAUTION"
        headline = f"PROCEED WITH CAUTION: Controlled execution for {req.activity}"
        rationale = (
            f"{req.weather} presents manageable operational risks if active monitoring, protective covers, "
            "and crew pacing controls are enforced."
        )
        hazards = [
            "Reduced visibility or sudden localized weather shifts",
            "Slippery access walkways or accelerated moisture evaporation",
        ]
        precautions = [
            "Keep waterproof tarpaulins and dewatering pumps on standby at the pour face",
            "Enforce non-slip footwear and monitor wind gusts every 30 minutes",
        ]
        alt = ["Start shift 1 hour earlier during calmer atmospheric window"]
    else:
        decision = "GO"
        headline = f"GO: Favorable conditions for {req.activity}"
        rationale = f"{req.weather} conditions support normal productivity and quality control for {req.activity}."
        hazards = ["Standard ambient sun exposure during midday peak hours"]
        precautions = [
            "Maintain regular hydration breaks and timely curing immediately after finishing",
            "Continue standard PPE and site housekeeping checks",
        ]
        alt = ["Primary daytime shift window is optimal"]

    fallback = WeatherAdvisorResponse(
        decision=decision,
        headline=headline,
        rationale=rationale,
        hazards=hazards,
        precautions=precautions,
        alternative_windows=alt,
        ai_mode="demo",
        model_used="constructai-weather-fallback",
    )
    return _validate_or_fallback(WeatherAdvisorResponse, ai_dict, fallback)
