from __future__ import annotations

from typing import Any

from ..schemas import (
    CURRENCY_META,
    AnalysisMetadata,
    ArchitecturalRoom,
    ArchitecturalVisualization,
    CostBreakdownItem,
    CrackAnalysisResponse,
    CrackFinding,
    DailyAdvisoryRequest,
    DailyAdvisoryResponse,
    ImageQualityAssessment,
    KnowledgeResponse,
    MaterialEstimateItem,
    PlanningRequest,
    PlanningResponse,
    PPEComplianceItem,
    SafetyAnalysisResponse,
    SafetyHazard,
    SchedulePhase,
    ValuationFactor,
    ValuationResponse,
    WeatherSnapshot,
    WorkabilityItem,
)
from .image_utils import ImageInspection


def _convert_inr(amount_inr: float, currency: str) -> float:
    rate = CURRENCY_META.get(currency, CURRENCY_META["INR"])["rate_from_inr"]
    return round(amount_inr * rate, 2)


def demo_safety_analysis(
    inspection: ImageInspection,
    site_zone: str,
    work_phase: str,
    notes: str,
    metadata: AnalysisMetadata,
) -> SafetyAnalysisResponse:
    if not inspection.valid:
        return SafetyAnalysisResponse(
            metadata=metadata,
            image_quality=ImageQualityAssessment(
                is_valid_construction_image=False,
                quality_status=inspection.quality_status,  # type: ignore[arg-type]
                confidence_score=15,
                notes=inspection.notes,
            ),
            overall_risk_level="none",
            safety_score=0,
            summary="Unable to perform visual safety audit because a valid site image was not provided or could not be decoded. Please upload a clear JPG/PNG/WEBP site photo.",
            ppe_compliance=[
                PPEComplianceItem(item="Hard Hat / Safety Helmet", status="not_applicable", details="Visual verification unavailable."),
                PPEComplianceItem(item="High-Visibility Vest", status="not_applicable", details="Visual verification unavailable."),
            ],
            hazards_detected=[],
            immediate_actions=["Capture and upload a well-lit, unobstructed photo of the active work zone."],
            compliant_observations=[],
        )

    low_quality = inspection.quality_status in {"low_resolution", "incomplete_view"}
    notes_lower = notes.lower()
    mentions_height = any(k in notes_lower or k in work_phase.lower() for k in ("scaffold", "roof", "height", "elevation", "facade"))
    mentions_excavation = any(k in notes_lower or k in work_phase.lower() for k in ("excavat", "trench", "foundation", "pit"))

    hazards = [
        SafetyHazard(
            hazard_type="PPE & Perimeter Control Verification",
            severity="medium" if not low_quality else "low",
            location_in_scene=f"{site_zone} active work perimeter",
            description=(
                f"Active {work_phase} zone analyzed ({inspection.width}x{inspection.height}). "
                "Verify continuous use of hard hats, safety footwear, and edge barricading around material staging."
            ),
            corrective_action="Conduct supervisor spot-check at zone entry and enforce mandatory PPE compliance.",
            standard_reference="IS 3696 / OSHA 1926 Subpart E",
        )
    ]

    if mentions_height:
        hazards.append(
            SafetyHazard(
                hazard_type="Fall Protection & Guardrail Integrity",
                severity="high",
                location_in_scene="Elevated working platform / scaffolding",
                description="Elevated work requires full-body harness anchorage (100% tie-off) and toe-boards along open edges.",
                corrective_action="Inspect scaffold planks, mid-rails, and lifeline anchors before resuming elevated tasks.",
                standard_reference="OSHA 1926.501 / IS 3696 Part 2",
            )
        )

    if mentions_excavation:
        hazards.append(
            SafetyHazard(
                hazard_type="Excavation Shoring & Cave-In Risk",
                severity="high",
                location_in_scene="Trench / foundation cut",
                description="Excavation faces must be sloped, benched, or shored with spoil piles kept at least 1m back from edge.",
                corrective_action="Check shoring struts daily and maintain dedicated ladder egress every 7.5m.",
                standard_reference="OSHA 1926 Subpart P / IS 3764",
            )
        )

    safety_score = 72 if len(hazards) == 1 else 58
    if low_quality:
        safety_score = max(45, safety_score - 12)

    return SafetyAnalysisResponse(
        metadata=metadata,
        image_quality=ImageQualityAssessment(
            is_valid_construction_image=True,
            quality_status=inspection.quality_status,  # type: ignore[arg-type]
            confidence_score=64 if low_quality else 82,
            notes=inspection.notes,
        ),
        overall_risk_level="high" if any(h.severity == "high" for h in hazards) else "medium",
        safety_score=safety_score,
        summary=(
            f"Safety audit completed for {site_zone} ({work_phase}). "
            + ("Image quality is limited; field supervisor verification is advised. " if low_quality else "")
            + f"Identified {len(hazards)} priority risk area(s) requiring preventive controls."
        ),
        ppe_compliance=[
            PPEComplianceItem(item="Hard Hat / Helmet (IS 2925)", status="partially_visible" if low_quality else "compliant", details="Verify chin straps in elevated/windy zones."),
            PPEComplianceItem(item="High-Visibility Vest", status="compliant", details="Ensure Class-2 vests near moving plant/machinery."),
            PPEComplianceItem(item="Safety Footwear (Steel Toe)", status="partially_visible", details="Confirm puncture-resistant soles for rebar/formwork crews."),
            PPEComplianceItem(item="Fall Arrest Harness", status="non_compliant" if mentions_height else "not_applicable", details="Mandatory above 1.8m working height." if mentions_height else "Not flagged for ground-level work."),
        ],
        hazards_detected=hazards,
        immediate_actions=[
            "Brief crew on zone-specific hazards before shift continuation.",
            "Confirm barricading tape, signage, and clear emergency access paths.",
            "Log corrective verification photo after remediation.",
        ],
        compliant_observations=[
            "Structured site zone metadata and work-phase context provided for audit traceability.",
            "Baseline housekeeping check initiated.",
        ],
    )


def demo_crack_analysis(
    inspection: ImageInspection,
    structural_element: str,
    material: str,
    notes: str,
    metadata: AnalysisMetadata,
) -> CrackAnalysisResponse:
    if not inspection.valid:
        return CrackAnalysisResponse(
            metadata=metadata,
            image_quality=ImageQualityAssessment(
                is_valid_construction_image=False,
                quality_status=inspection.quality_status,  # type: ignore[arg-type]
                confidence_score=10,
                notes=inspection.notes,
            ),
            crack_detected=False,
            structural_urgency="inconclusive",
            overall_severity="none",
            confidence_score=10,
            structural_element=structural_element,
            summary="Cannot assess structural cracks without a valid, readable close-up image of the structural surface.",
            findings=[],
            recommended_tests=["Capture a sharp close-up photo with a ruler or coin placed next to the crack for scale."],
        )

    low_quality = inspection.quality_status in {"low_resolution", "incomplete_view"}
    notes_lower = notes.lower()

    if "diagonal" in notes_lower or "shear" in notes_lower or "beam" in structural_element.lower():
        orientation = "diagonal"
        crack_type = "Diagonal Shear / Stress Concentration Crack"
        severity = "high"
        urgency = "engineer_inspection_recommended"
        width = "1.2 - 2.5 mm"
        causes = [
            "Diagonal tension exceeding shear capacity near support or opening corners",
            "Differential foundation settlement or uneven load transfer",
        ]
        actions = [
            "Install crack-width tell-tale gauges and record readings weekly",
            "Engage a licensed structural engineer for load-path & shear reinforcement evaluation",
            "Inject low-viscosity structural epoxy only after confirming movement has stabilized",
        ]
    elif "horizontal" in notes_lower or "column" in structural_element.lower():
        orientation = "horizontal"
        crack_type = "Horizontal Flexural / Rebar Corrosion Spall Risk"
        severity = "medium"
        urgency = "monitor_closely"
        width = "0.5 - 1.2 mm"
        causes = [
            "Flexural bending stress or moisture ingress causing reinforcement oxidation",
            "Inadequate concrete cover or cold joint weakness",
        ]
        actions = [
            "Check for rust staining or hollow sounding (delamination) using a tapping hammer",
            "Chip loose cover if spalling exists, apply zinc-rich anti-corrosion primer, and patch with polymer-modified mortar",
        ]
    else:
        orientation = "hairline_map" if inspection.contrast < 28 else "vertical"
        crack_type = "Plastic / Drying Shrinkage Crack" if orientation == "hairline_map" else "Vertical Thermal / Settlement Crack"
        severity = "low" if orientation == "hairline_map" else "medium"
        urgency = "routine_maintenance" if severity == "low" else "monitor_closely"
        width = "0.2 - 0.5 mm" if severity == "low" else "0.5 - 1.0 mm"
        causes = [
            "Rapid moisture loss during initial concrete/plaster curing",
            "Thermal expansion-contraction cycles across dissimilar materials (masonry to RCC)",
        ]
        actions = [
            "V-groove and seal with flexible elastomeric/polyurethane crack filler",
            "Verify roof/wall waterproofing to prevent water ingress and freeze/corrosion cycles",
        ]

    return CrackAnalysisResponse(
        metadata=metadata,
        image_quality=ImageQualityAssessment(
            is_valid_construction_image=True,
            quality_status=inspection.quality_status,  # type: ignore[arg-type]
            confidence_score=58 if low_quality else 81,
            notes=inspection.notes,
        ),
        crack_detected=True,
        structural_urgency=urgency,  # type: ignore[arg-type]
        overall_severity=severity,  # type: ignore[arg-type]
        confidence_score=58 if low_quality else 81,
        structural_element=f"{structural_element} ({material})",
        summary=(
            f"Diagnostic scan of {structural_element} ({material}) indicates potential {crack_type.lower()} "
            f"with estimated width {width}. "
            + ("Low image contrast/resolution limits exact measurement; use a physical crack-width card." if low_quality else "")
        ),
        findings=[
            CrackFinding(
                crack_type=crack_type,
                orientation=orientation,  # type: ignore[arg-type]
                severity=severity,  # type: ignore[arg-type]
                estimated_width_mm=width,
                probable_causes=causes,
                corrective_actions=actions,
                monitoring_advice="Mark crack ends with date/initials and re-measure after 14 days and after heavy rain.",
            )
        ],
        recommended_tests=[
            "Crack-width comparator card / optical microscope gauge",
            "Rebound Hammer (IS 13311 Part 2) for surface concrete strength",
            "Ultrasonic Pulse Velocity (UPV) test if structural depth penetration is suspected",
        ],
    )


def demo_planning_response(req: PlanningRequest, metadata: AnalysisMetadata) -> PlanningResponse:
    tier_rate_inr = {
        "economy": 1750.0,
        "standard": 2350.0,
        "premium": 3200.0,
        "luxury": 4500.0,
    }[req.quality_tier]

    type_multiplier = {
        "residential_house": 1.0,
        "apartment_building": 1.08,
        "commercial_office": 1.22,
        "warehouse_industrial": 0.85,
        "renovation": 0.72,
    }[req.project_type]

    soil_multiplier = {
        "hard_rock": 0.98,
        "firm_clay": 1.0,
        "sandy_loam": 1.03,
        "black_cotton_expansive": 1.12,
        "unknown": 1.05,
    }[req.soil_type]

    cost_per_sqft_inr = tier_rate_inr * type_multiplier * soil_multiplier
    total_inr = req.built_up_area_sqft * cost_per_sqft_inr

    symbol = CURRENCY_META[req.currency]["symbol"]
    total_cost = _convert_inr(total_inr, req.currency)
    cost_per_sqft = _convert_inr(cost_per_sqft_inr, req.currency)

    area = req.built_up_area_sqft
    cement_bags = round(area * 0.42, 0)
    steel_kg = round(area * (4.2 if req.floors > 2 else 3.6), 0)
    sand_cft = round(area * 1.85, 0)
    aggregate_cft = round(area * 1.35, 0)
    bricks_nos = round(area * 9.5, 0)

    materials_boq = [
        MaterialEstimateItem(material="OPC/PPC Cement (50 kg bags)", quantity=cement_bags, unit="bags", estimated_cost=_convert_inr(cement_bags * 410, req.currency), specification="IS 1489 PPC / Grade 53 OPC for RCC"),
        MaterialEstimateItem(material="TMT Reinforcement Steel (Fe 500D)", quantity=steel_kg, unit="kg", estimated_cost=_convert_inr(steel_kg * 72, req.currency), specification="IS 1786 Fe 500D/550D ductile bars"),
        MaterialEstimateItem(material="M-Sand / River Sand", quantity=sand_cft, unit="cu.ft", estimated_cost=_convert_inr(sand_cft * 62, req.currency), specification="IS 383 Zone II washed M-sand"),
        MaterialEstimateItem(material="Coarse Aggregate (20mm & 10mm)", quantity=aggregate_cft, unit="cu.ft", estimated_cost=_convert_inr(aggregate_cft * 48, req.currency), specification="Crushed angular granite aggregate"),
        MaterialEstimateItem(material="AAC Blocks / Red Clay Bricks", quantity=bricks_nos, unit="nos", estimated_cost=_convert_inr(bricks_nos * 11, req.currency), specification="IS 2185 AAC blocks or Class-A bricks"),
        MaterialEstimateItem(material="Flooring, Tiles & Stone Finishes", quantity=round(area * 1.08, 0), unit="sq.ft", estimated_cost=_convert_inr(total_inr * 0.14, req.currency), specification=f"{req.quality_tier.title()} tier vitrified/stone package"),
    ]

    breakdown_ratios = [
        ("Substructure & Foundation", 0.14),
        ("RCC Superstructure & Masonry", 0.34),
        ("MEP (Electrical, Plumbing, HVAC)", 0.18),
        ("Flooring, Joinery & Finishes", 0.24),
        ("Design, Permits & Contingency (10%)", 0.10),
    ]
    cost_breakdown = [
        CostBreakdownItem(
            category=name,
            amount=round(total_cost * ratio, 2),
            percentage=round(ratio * 100, 1),
        )
        for name, ratio in breakdown_ratios
    ]

    base_weeks = max(16, int(round(14 + (area / 350.0) + (req.floors * 3.5))))
    p1 = max(2, int(round(base_weeks * 0.12)))
    p2 = max(3, int(round(base_weeks * 0.18)))
    p3 = max(5, int(round(base_weeks * 0.32)))
    p4 = max(3, int(round(base_weeks * 0.20)))
    p5 = max(2, base_weeks - (p1 + p2 + p3 + p4))

    schedule_phases = [
        SchedulePhase(phase_number=1, phase_name="Site Clearing, Soil Test & Layout", start_week=1, duration_weeks=p1, dependencies=[], key_deliverables=["Geotechnical report", "Centerline marking", "Site hoarding"], crew_size=8),
        SchedulePhase(phase_number=2, phase_name="Excavation & Foundation / Plinth", start_week=1 + p1, duration_weeks=p2, dependencies=["Phase 1"], key_deliverables=["Footings", "Plinth beam", "Anti-termite treatment"], crew_size=16),
        SchedulePhase(phase_number=3, phase_name="RCC Superstructure & Brickwork", start_week=1 + p1 + p2, duration_weeks=p3, dependencies=["Phase 2"], key_deliverables=["Columns & slabs", "Staircase", "External & internal walls"], crew_size=26),
        SchedulePhase(phase_number=4, phase_name="MEP Rough-in & Plastering", start_week=1 + p1 + p2 + p3, duration_weeks=p4, dependencies=["Phase 3"], key_deliverables=["Conduits & plumbing lines", "Internal/external plaster", "Waterproofing"], crew_size=18),
        SchedulePhase(phase_number=5, phase_name="Flooring, Painting & Handover", start_week=1 + p1 + p2 + p3 + p4, duration_weeks=p5, dependencies=["Phase 4"], key_deliverables=["Tile laying", "Doors/windows", "Testing & commissioning"], crew_size=14),
    ]

    floor_area = round(area / max(1, req.floors), 0)
    rooms = [
        ArchitecturalRoom(name="Living / Reception Hall", floor=1, x_pct=4, y_pct=6, w_pct=50, h_pct=44, area_sqft=round(floor_area * 0.28, 0), color="#dbeafe"),
        ArchitecturalRoom(name="Kitchen & Utility", floor=1, x_pct=56, y_pct=6, w_pct=40, h_pct=34, area_sqft=round(floor_area * 0.18, 0), color="#fef3c7"),
        ArchitecturalRoom(name="Staircase & Lift Core", floor=1, x_pct=56, y_pct=42, w_pct=18, h_pct=24, area_sqft=round(floor_area * 0.08, 0), color="#e2e8f0"),
        ArchitecturalRoom(name="Primary Suite / Studio", floor=1, x_pct=4, y_pct=52, w_pct=50, h_pct=42, area_sqft=round(floor_area * 0.26, 0), color="#dcfce7"),
        ArchitecturalRoom(name="Guest / Study & Bath", floor=1, x_pct=76, y_pct=42, w_pct=20, h_pct=52, area_sqft=round(floor_area * 0.20, 0), color="#f3e8ff"),
    ]

    risk_notes = [
        f"Soil advisory ({req.soil_type.replace('_', ' ')}): "
        + ("Under-reamed piles or raft foundation strongly recommended for expansive soil." if req.soil_type == "black_cotton_expansive" else "Verify safe bearing capacity (SBC) with trial pit / SPT before footing pour."),
        "Maintain minimum 10% budget contingency for steel/cement price fluctuations.",
        "Enforce 14-day wet curing on all RCC slabs and beams per IS 456.",
    ]

    return PlanningResponse(
        metadata=metadata,
        project_name=req.project_name,
        currency=req.currency,
        currency_symbol=symbol,
        total_estimated_cost=total_cost,
        cost_per_sqft=cost_per_sqft,
        total_duration_weeks=p1 + p2 + p3 + p4 + p5,
        executive_summary=(
            f"Comprehensive construction plan for {req.project_name} ({req.built_up_area_sqft:,.0f} sq.ft across {req.floors} floor(s), "
            f"{req.quality_tier} finish in {req.location}). Estimated total outlay is {symbol}{total_cost:,.2f} over {p1 + p2 + p3 + p4 + p5} weeks."
        ),
        materials_boq=materials_boq,
        cost_breakdown=cost_breakdown,
        schedule_phases=schedule_phases,
        architectural_visualization=ArchitecturalVisualization(
            architectural_style=f"Contemporary Tropical Modern ({req.quality_tier.title()})",
            design_concept="Cross-ventilated open core with daylight harvesting, centralized wet shafts, and passive solar shading.",
            dimensions_label=f"Approx. {floor_area:,.0f} sq.ft per floor plate ({req.floors} levels)",
            rooms=rooms,
            elevation_notes=[
                "Double-height entrance overhang with 900mm chajja sunshades on South/West glazing.",
                "AAC block exterior walls with weather-shield elastomeric coating.",
                "Parapet height 1.05m with solar-ready terrace waterproofing.",
            ],
            sustainability_features=[
                "Rainwater harvesting recharge pit (10,000L capacity)",
                "Rooftop solar PV conduit provision",
                "Low-flow dual-flush plumbing fixtures & LED lighting",
            ],
        ),
        risk_mitigation_notes=risk_notes,
    )


def demo_valuation_response(
    property_title: str,
    location: str,
    property_type: str,
    area_sqft: float,
    age_years: int,
    bedrooms: int,
    amenities: str,
    currency: str,
    inspection: ImageInspection,
    metadata: AnalysisMetadata,
) -> ValuationResponse:
    loc_lower = location.lower()
    base_rate_inr = 6500.0
    if any(city in loc_lower for city in ("mumbai", "bandra", "south delhi", "manhattan", "london", "dubai")):
        base_rate_inr = 18500.0
    elif any(city in loc_lower for city in ("bengaluru", "bangalore", "hyderabad", "pune", "gurgaon", "chennai", "noida")):
        base_rate_inr = 9200.0
    elif any(city in loc_lower for city in ("jaipur", "kochi", "ahmedabad", "indore", "lucknow")):
        base_rate_inr = 5800.0

    type_factor = {
        "apartment": 1.0,
        "independent_house": 1.15,
        "villa": 1.28,
        "commercial": 1.35,
        "plot": 0.78,
    }.get(property_type, 1.0)

    depreciation = max(0.68, 1.0 - (age_years * 0.011))
    amenity_list = [a.strip() for a in amenities.split(",") if a.strip()]
    amenity_boost = 1.0 + min(0.18, len(amenity_list) * 0.03)

    rate_inr = base_rate_inr * type_factor * depreciation * amenity_boost
    estimated_inr = area_sqft * rate_inr
    monthly_rent_inr = estimated_inr * 0.0029

    symbol = CURRENCY_META.get(currency, CURRENCY_META["INR"])["symbol"]
    est_val = _convert_inr(estimated_inr, currency)
    low_val = _convert_inr(estimated_inr * 0.91, currency)
    high_val = _convert_inr(estimated_inr * 1.09, currency)
    ppsf = _convert_inr(rate_inr, currency)
    monthly_rent = _convert_inr(monthly_rent_inr, currency)

    condition_grade = "A - Excellent" if age_years <= 3 else ("B - Good" if age_years <= 10 else ("C - Average" if age_years <= 20 else "D - Needs Renovation"))
    if not inspection.valid and inspection.quality_status != "no_image":
        condition_grade = "Unverified"

    return ValuationResponse(
        metadata=metadata,
        property_title=property_title,
        location=location,
        currency=currency,  # type: ignore[arg-type]
        currency_symbol=symbol,
        estimated_value=est_val,
        value_range_low=low_val,
        value_range_high=high_val,
        price_per_sqft=ppsf,
        annual_appreciation_pct=7.4 if base_rate_inr >= 9000 else 6.1,
        estimated_monthly_rent=monthly_rent,
        rental_yield_pct=round((monthly_rent * 12 / max(1.0, est_val)) * 100, 2),
        condition_grade=condition_grade,  # type: ignore[arg-type]
        executive_summary=(
            f"Estimated fair market value for {property_title} ({area_sqft:,.0f} sq.ft {property_type.replace('_', ' ')} in {location}) "
            f"is {symbol}{est_val:,.2f} (range {symbol}{low_val:,.2f} – {symbol}{high_val:,.2f})."
        ),
        valuation_factors=[
            ValuationFactor(factor="Micro-market Location Demand", impact="positive", weight_pct=40, rationale=f"{location} infrastructure & connectivity benchmarked."),
            ValuationFactor(factor="Building Age & Structural Depreciation", impact="neutral" if age_years <= 10 else "negative", weight_pct=25, rationale=f"Structure age of {age_years} year(s) adjusted via straight-line depreciation factor."),
            ValuationFactor(factor="Amenities & Configuration", impact="positive" if amenity_list else "neutral", weight_pct=20, rationale=f"{len(amenity_list)} listed value-add amenities factored ({bedrooms} BHK/units)."),
            ValuationFactor(factor="Visual / Physical Condition", impact="positive" if inspection.valid else "neutral", weight_pct=15, rationale=inspection.notes if inspection.valid else "No valid inspection photo uploaded; benchmarked on age."),
        ],
        value_enhancement_tips=[
            "Refresh exterior elastomeric paint & lobby lighting to boost buyer curb appeal by 4–6%.",
            "Install modular kitchen / smart energy metering for higher rental yield.",
            "Keep structural audit & waterproofing warranty certificates documented for bank appraisal.",
        ],
        comparable_notes=f"Derived from regional {property_type.replace('_', ' ')} baseline at {symbol}{ppsf:,.2f}/sq.ft adjusted for age and amenities.",
    )


def demo_daily_advisory(
    req: DailyAdvisoryRequest,
    weather: WeatherSnapshot,
    metadata: AnalysisMetadata,
) -> DailyAdvisoryResponse:
    rain = weather.precipitation_mm
    wind = weather.wind_speed_kmh
    temp = weather.temperature_c

    workability: list[WorkabilityItem] = []
    has_halt = False
    has_caution = False

    for act in req.planned_activities:
        act_l = act.lower()
        if "crane" in act_l or "lift" in act_l or "height" in act_l:
            if wind >= 45:
                status = "halt_unsafe"
                guidance = f"Wind speed {wind:.1f} km/h exceeds safe crane limit (45 km/h). Suspend tower/mobile crane lifts."
                has_halt = True
            elif wind >= 30:
                status = "proceed_with_caution"
                guidance = f"Moderate wind ({wind:.1f} km/h): use tag lines on all loads and monitor anemometer."
                has_caution = True
            else:
                status = "optimal"
                guidance = f"Wind ({wind:.1f} km/h) within safe lifting envelope."
        elif "concrete" in act_l or "pour" in act_l or "slab" in act_l:
            if rain >= 8:
                status = "delay_recommended"
                guidance = f"Active rain ({rain:.1f} mm) risks diluting w/c ratio and washout. Tarpaulin protection required."
                has_caution = True
            elif temp >= 38:
                status = "proceed_with_caution"
                guidance = f"High ambient temperature ({temp:.1f}°C): schedule pour early morning/evening and start curing immediately."
                has_caution = True
            else:
                status = "optimal"
                guidance = "Favorable ambient conditions for placing and finishing concrete."
        elif "paint" in act_l or "waterproof" in act_l:
            if rain > 0.5 or weather.humidity_pct >= 85:
                status = "delay_recommended"
                guidance = f"High humidity ({weather.humidity_pct:.0f}%) or rain ({rain:.1f} mm) prevents proper coat adhesion."
                has_caution = True
            else:
                status = "optimal"
                guidance = "Surface drying conditions suitable for coatings."
        else:
            if rain >= 15 or wind >= 55:
                status = "halt_unsafe"
                guidance = "Severe weather threshold reached; shift crew to covered indoor tasks."
                has_halt = True
            elif rain >= 2 or temp >= 40:
                status = "proceed_with_caution"
                guidance = "Provide hydration breaks / wet-weather slip mats and inspect electrical leads."
                has_caution = True
            else:
                status = "optimal"
                guidance = "Normal site productivity expected."

        workability.append(WorkabilityItem(activity=act, status=status, guidance=guidance))  # type: ignore[arg-type]

    readiness = "red_restricted" if has_halt else ("amber_caution" if has_caution else "green_optimal")

    return DailyAdvisoryResponse(
        metadata=metadata,
        weather=weather,
        overall_site_readiness=readiness,  # type: ignore[arg-type]
        executive_brief=(
            f"Site readiness for {weather.location} ({req.crew_count} crew): {readiness.replace('_', ' ').upper()}. "
            f"Current weather: {weather.temperature_c}°C, {weather.humidity_pct}% RH, wind {weather.wind_speed_kmh} km/h, rain {weather.precipitation_mm} mm."
        ),
        activity_workability=workability,
        toolbox_talk_topic="Weather-Adaptive Safe Work Practices & Daily Housekeeping",
        toolbox_talk_points=[
            f"Brief all {req.crew_count} workers on today's wind ({weather.wind_speed_kmh} km/h) and heat ({weather.temperature_c}°C) thresholds.",
            "Verify GFCI/ELCB protection on all portable power tools, especially on damp surfaces.",
            "Keep hydration stations stocked and verify emergency muster point access is clear.",
        ],
        daily_checklist=[
            "Pre-shift PPE & permit-to-work verification completed",
            "Scaffolding green-tag inspection signed",
            "Material delivery & crane swing zone barricaded",
            "End-of-shift curing water & site security check scheduled",
        ],
    )


def demo_knowledge_response(
    question: str,
    context: str,
    inspection: ImageInspection,
    metadata: AnalysisMetadata,
) -> KnowledgeResponse:
    q_l = question.lower()

    if any(k in q_l for k in ("m20", "m25", "mix", "concrete", "curing", "slump")):
        topic = "Concrete Technology & Mix Design"
        direct = (
            "For structural RCC under IS 456:2000, minimum grade is M20 (1:1.5:3 nominal mix or design mix; 20 MPa 28-day characteristic strength). "
            "Water-cement ratio should not exceed 0.55 for mild exposure, with continuous wet curing for at least 7 days (10–14 days for PPC/blended cement)."
        )
        specs = [
            "M20 Nominal Mix (approx.): 1 Cement : 1.5 Fine Aggregate : 3 Coarse Aggregate by volume",
            "M25 & above: Mandatory Design Mix per IS 10262:2019",
            "Recommended slump for pumped/RCC beams & columns: 75–100 mm",
        ]
        standards = ["IS 456:2000 (Plain & Reinforced Concrete)", "IS 10262:2019 (Concrete Mix Proportioning)", "ACI 318"]
        steps = [
            "Test cement soundness, aggregate silt content (<8%), and water pH (6.0–8.5).",
            "Batch materials by weight rather than volume whenever possible.",
            "Vibrate concrete with needle vibrator without over-vibrating to avoid segregation.",
            "Start ponding/hessian wet curing within 24 hours of placement.",
        ]
        pitfalls = [
            "Adding extra site water to increase workability severely drops compressive strength.",
            "Premature formwork striking before minimum curing period causes deflection cracks.",
        ]
    elif any(k in q_l for k in ("steel", "rebar", "cover", "lap", "reinforcement")):
        topic = "Reinforcement & Structural Detailing"
        direct = (
            "Nominal concrete cover protects rebar against corrosion and fire: 20mm for slabs, 25mm for beams, 40mm for columns, and 50mm for footings (IS 456). "
            "Use Fe 500D or Fe 550D ductile TMT bars and stagger lap splices away from maximum bending moment zones."
        )
        specs = [
            "Minimum clear cover: Footing 50mm, Column 40mm, Beam 25mm, Slab 20mm",
            "Typical tension lap length: 45d to 50d (where d = bar diameter) for M25 concrete",
            "No more than 50% of bars should be lapped at a single cross-section",
        ]
        standards = ["IS 456:2000", "IS 1786:2008 (High Strength Deformed Steel Bars)", "IS 13920:2016 (Ductile Detailing)"]
        steps = [
            "Use factory-made cover blocks (mortar/PVC) — never broken brick pieces.",
            "Ensure 135-degree seismic hooks on stirrups and column ties per IS 13920.",
            "Inspect bar spacing, chair bars, and binding wire tightness before pour clearance.",
        ]
        pitfalls = [
            "Using brick bats as cover spacers creates porous moisture paths leading to spalling.",
            "Missing top-bar chairs in slabs leads to negative moment cracking near supports.",
        ]
    else:
        topic = "General Construction Engineering & Site Best Practices"
        direct = (
            f"Regarding '{question}': Apply code-compliant material verification, documented quality checklists (ITP), and preventive HSE controls. "
            + (f"Attached visual reference ({inspection.width}x{inspection.height}) noted in context. " if inspection.valid else "")
            + (f"Additional context considered: {context}" if context else "")
        )
        specs = [
            "Verify approved 'Good for Construction' (GFC) drawings prior to execution",
            "Maintain cube testing (3 cubes per sample) and material test certificates (MTC)",
            "Enforce tolerance checks (+/- 5mm plumbness, +/- 6mm slab level)",
        ]
        standards = ["National Building Code (NBC 2016)", "IS 456:2000", "OSHA 1926 / IS 3696"]
        steps = [
            "Review structural & MEP GFC drawings to eliminate clashes before work starts.",
            "Verify raw material batch certificates and site storage conditions.",
            "Execute work with mid-stage quality inspection sign-offs.",
            "Document as-built dimensions and curing/testing logs.",
        ]
        pitfalls = [
            "Executing site changes verbally without structural engineer sign-off.",
            "Skipping waterproofing flood tests (minimum 48–72 hours) in wet areas.",
        ]

    return KnowledgeResponse(
        metadata=metadata,
        question=question,
        topic_category=topic,
        direct_answer=direct,
        technical_specifications=specs,
        referenced_standards=standards,
        step_by_step_guidance=steps,
        common_pitfalls=pitfalls,
    )
