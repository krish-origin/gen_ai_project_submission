"""Automated API contract and edge-case tests for ConstructAI backend."""

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "online"
    assert len(data["modules"]) == 8


def test_safety_monitor_with_text_and_document():
    res = client.post(
        "/api/safety-monitor",
        data={"text": "Workers on scaffold at 3rd floor without harness"},
        files={"document": ("safety_log.txt", b"Morning check: scaffold plank loose on east bay", "text/plain")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["risk_level"] in {"Low", "Medium", "High", "Critical"}
    assert len(data["hazards"]) > 0
    assert len(data["missing_ppe"]) > 0
    assert data["document_insights"] is not None
    assert "safety_log.txt" in data["document_insights"]


def test_safety_monitor_rejects_empty_payload():
    res = client.post("/api/safety-monitor", data={"text": ""})
    assert res.status_code == 422


def test_crack_detection_diagonal():
    res = client.post(
        "/api/crack-detection",
        data={"text": "Diagonal shear crack 2mm wide near RCC beam column joint"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["severity"] in {"Minor", "Moderate", "Severe", "Critical"}
    assert len(data["recommended_repairs"]) > 0


def test_project_planner_returns_inr_and_visualization():
    res = client.post(
        "/api/project-planner",
        json={
            "description": "G+1 residential house on 30x40 plot",
            "plot_size": "30x40",
            "construction_type": "Residential RCC",
            "location": "Bengaluru",
            "floors": 2,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["materials"]["cement_bags"] > 0
    assert data["cost_breakdown_inr"]["currency"] == "INR"
    assert data["cost_breakdown_inr"]["total"] > 0
    assert len(data["schedule"]) >= 3
    assert "pollinations" in data["visualization"]["image_url"]
    assert "<svg" in data["visualization"]["fallback_svg"]


def test_valuation_supports_json_and_formdata():
    json_res = client.post(
        "/api/real-estate-valuation",
        json={
            "location": "Indiranagar, Bengaluru",
            "area": 1450,
            "property_type": "Residential",
            "building_age": 4,
            "amenities": "Parking, Gym, Solar",
        },
    )
    assert json_res.status_code == 200
    assert json_res.json()["estimated_value_inr"] > 0

    form_res = client.post(
        "/api/real-estate-valuation",
        data={
            "location": "Pune",
            "area": "1200",
            "property_type": "Commercial",
            "building_age": "2",
            "amenities": "Lift, Power Backup",
        },
    )
    assert form_res.status_code == 200
    assert form_res.json()["price_per_sqft_inr"] > 0


def test_knowledge_base_doc_gen():
    res = client.post(
        "/api/knowledge-base",
        json={"category": "doc_gen", "query": "Scaffolding erection inspection checklist"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "Scaffolding" in data["document_markdown"]
    assert len(data["procedures"]) > 0


def test_chatbot_site_assistant_and_weather_advisor():
    chat_res = client.post("/api/chatbot", json={"query": "Minimum curing period for M25 slab?"})
    assert chat_res.status_code == 200
    assert len(chat_res.json()["reply"]) > 10

    site_res = client.post(
        "/api/site-assistant",
        json={"activity": "Concreting", "labour_count": 14, "site_condition": "Normal"},
    )
    assert site_res.status_code == 200
    assert len(site_res.json()["tasks"]) > 0

    weather_res = client.post(
        "/api/weather-advisor",
        json={"activity": "Slab Concreting", "weather": "Heavy Rain"},
    )
    assert weather_res.status_code == 200
    assert weather_res.json()["decision"] == "NO-GO"
