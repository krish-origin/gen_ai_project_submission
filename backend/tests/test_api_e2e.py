from __future__ import annotations

import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app.config import Settings
from app.deps import get_llm_service, get_store
from app.main import create_app
from app.schemas import (
    CrackAnalysisResponse,
    DailyAdvisoryResponse,
    KnowledgeResponse,
    PlanningResponse,
    SafetyAnalysisResponse,
    ValuationResponse,
)
from app.services.llm_client import MultimodalLLMService
from app.storage import HybridJSONStore


def _make_png_bytes(width: int = 400, height: int = 300, draw_pattern: bool = True) -> bytes:
    img = Image.new("RGB", (width, height), color=(215, 218, 222))
    if draw_pattern:
        draw = ImageDraw.Draw(img)
        draw.rectangle([40, 40, width - 40, height - 40], outline=(60, 65, 75), width=4)
        draw.line([(60, 60), (width - 60, height - 60)], fill=(35, 35, 35), width=3)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture()
def client(tmp_path: Path):
    test_settings = Settings(
        llm_provider="demo",
        gemini_api_key="",
        openai_api_key="",
        allow_demo_fallback=True,
        data_dir=str(tmp_path / "data"),
        max_upload_mb=2,
        default_currency="INR",
    )

    get_store.cache_clear()
    get_llm_service.cache_clear()

    store = HybridJSONStore(test_settings)
    llm = MultimodalLLMService(test_settings)

    app = create_app()
    from app.config import get_settings

    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_store] = lambda: store
    app.dependency_overrides[get_llm_service] = lambda: llm

    with TestClient(app) as tc:
        yield tc, store, test_settings

    app.dependency_overrides.clear()


def test_health_and_config(client):
    tc, _, _ = client
    res = tc.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["default_currency"] == "INR"

    cfg = tc.get("/api/config")
    assert cfg.status_code == 200
    assert "INR" in cfg.json()["currencies"]
    assert len(cfg.json()["providers"]) == 3


def test_safety_analysis_valid_image_and_edge_cases(client):
    tc, _, _ = client
    good_img = _make_png_bytes(480, 360)
    res = tc.post(
        "/api/safety/analyze",
        data={"site_zone": "Tower B Roof", "work_phase": "Scaffolding & Slab", "notes": "Workers at height"},
        files={"image": ("site.png", good_img, "image/png")},
    )
    assert res.status_code == 200
    parsed = SafetyAnalysisResponse.model_validate(res.json())
    assert parsed.image_quality.is_valid_construction_image is True
    assert parsed.overall_risk_level == "high"
    assert len(parsed.hazards_detected) >= 2
    assert parsed.metadata.image_url is not None

    # Edge case 1: corrupted non-image bytes
    bad_res = tc.post(
        "/api/safety/analyze",
        data={"site_zone": "Gate 1"},
        files={"image": ("corrupt.jpg", b"not-a-real-image-payload-1234567890", "image/jpeg")},
    )
    assert bad_res.status_code == 200
    bad_parsed = SafetyAnalysisResponse.model_validate(bad_res.json())
    assert bad_parsed.image_quality.is_valid_construction_image is False
    assert bad_parsed.image_quality.quality_status == "unrelated_or_unusable"
    assert bad_parsed.safety_score == 0

    # Edge case 2: tiny incomplete image
    tiny_img = _make_png_bytes(64, 64, draw_pattern=False)
    tiny_res = tc.post(
        "/api/safety/analyze",
        data={"site_zone": "Basement"},
        files={"image": ("tiny.png", tiny_img, "image/png")},
    )
    assert tiny_res.status_code == 200
    tiny_parsed = SafetyAnalysisResponse.model_validate(tiny_res.json())
    assert tiny_parsed.image_quality.quality_status == "low_resolution"


def test_crack_analysis_valid_and_missing_image(client):
    tc, _, _ = client
    img = _make_png_bytes(420, 420)
    res = tc.post(
        "/api/cracks/analyze",
        data={"structural_element": "RCC Beam B4", "material": "Reinforced Concrete", "notes": "Diagonal crack near support"},
        files={"image": ("beam_crack.png", img, "image/png")},
    )
    assert res.status_code == 200
    parsed = CrackAnalysisResponse.model_validate(res.json())
    assert parsed.crack_detected is True
    assert parsed.findings[0].orientation == "diagonal"
    assert parsed.structural_urgency == "engineer_inspection_recommended"

    # Edge case: missing image
    no_img = tc.post("/api/cracks/analyze", data={"structural_element": "Column C1"})
    assert no_img.status_code == 200
    no_parsed = CrackAnalysisResponse.model_validate(no_img.json())
    assert no_parsed.crack_detected is False
    assert no_parsed.structural_urgency == "inconclusive"


def test_planning_generation_and_validation(client):
    tc, _, _ = client
    res = tc.post(
        "/api/planning/generate",
        json={
            "project_name": "Sunrise Residency",
            "project_type": "residential_house",
            "built_up_area_sqft": 2400,
            "floors": 2,
            "quality_tier": "standard",
            "location": "Bengaluru, India",
            "currency": "INR",
            "soil_type": "firm_clay",
        },
    )
    assert res.status_code == 200
    plan = PlanningResponse.model_validate(res.json())
    assert plan.currency == "INR"
    assert plan.currency_symbol == "₹"
    assert plan.total_estimated_cost > 0
    assert len(plan.materials_boq) >= 5
    assert len(plan.schedule_phases) == 5
    assert len(plan.architectural_visualization.rooms) >= 4

    # Edge case: invalid negative area rejected with 422
    invalid_res = tc.post(
        "/api/planning/generate",
        json={"project_name": "Bad", "built_up_area_sqft": -100, "floors": 1, "currency": "INR"},
    )
    assert invalid_res.status_code == 422


def test_valuation_and_currency(client):
    tc, _, _ = client
    res = tc.post(
        "/api/valuation/estimate",
        data={
            "property_title": "Koramangala 3BHK",
            "location": "Bengaluru, India",
            "property_type": "apartment",
            "area_sqft": 1600,
            "age_years": 3,
            "bedrooms": 3,
            "amenities": "Parking, Gym, Solar",
            "currency": "USD",
        },
    )
    assert res.status_code == 200
    val = ValuationResponse.model_validate(res.json())
    assert val.currency == "USD"
    assert val.value_range_low < val.estimated_value < val.value_range_high


def test_daily_advisory_and_knowledge_and_history_persistence(client):
    tc, store, test_settings = client
    adv = tc.post(
        "/api/assistant/daily-advisory",
        json={
            "location": "Mumbai, India",
            "planned_activities": ["Concrete Pouring", "Crane Lifting", "Exterior Painting"],
            "crew_count": 32,
            "use_live_weather": False,
            "manual_temperature_c": 31.0,
            "manual_humidity_pct": 88.0,
            "manual_wind_kmh": 48.0,
            "manual_precipitation_mm": 10.0,
        },
    )
    assert adv.status_code == 200
    adv_parsed = DailyAdvisoryResponse.model_validate(adv.json())
    assert adv_parsed.overall_site_readiness == "red_restricted"

    know = tc.post(
        "/api/assistant/knowledge",
        data={"question": "What is the minimum concrete cover and curing period for M25 slab?"},
    )
    assert know.status_code == 200
    know_parsed = KnowledgeResponse.model_validate(know.json())
    assert "IS 456" in " ".join(know_parsed.referenced_standards)

    # Verify history & JSON file persistence across reload
    hist = tc.get("/api/history")
    assert hist.status_code == 200
    records = hist.json()
    assert len(records) == 2

    reloaded_store = HybridJSONStore(test_settings)
    assert len(reloaded_store.list_records()) == 2

    # Delete one record
    rec_id = records[0]["record_id"]
    del_res = tc.delete(f"/api/history/{rec_id}")
    assert del_res.status_code == 200
    assert len(tc.get("/api/history").json()) == 1
