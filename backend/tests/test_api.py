from fastapi.testclient import TestClient
from app.config import settings
from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_journal_light_stress_returns_analysis_card() -> None:
    response = client.post(
        "/api/v1/journal/analyze",
        json={
            "text": "Hari ini saya merasa lelah karena tugas kuliah menumpuk dan agak cemas.",
            "mood_hint": "lelah",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "ringan"
    assert data["stop_self_reflection"] is False
    assert data["analysis_card"] is not None
    assert "bukan diagnosis" in data["disclaimer"].lower()


def test_journal_crisis_input_stops_reflection_and_shows_help() -> None:
    response = client.post(
        "/api/v1/journal/analyze",
        json={
            "text": "Saya merasa putus asa dan ada pikiran ingin menyakiti diri sendiri.",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "krisis"
    assert data["stop_self_reflection"] is True
    assert data["analysis_card"] is None
    assert data["empathic_message"] is not None
    assert len(data["help_resources"]) >= 1


def test_tadabbur_rag_returns_curated_metadata() -> None:
    response = client.post(
        "/api/v1/tadabbur/search",
        json={"query": "cemas dan gelisah", "top_k": 2},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["total_found"] >= 1
    first = data["results"][0]
    assert "source_metadata" in first
    assert first["source_metadata"]["reference"]
    assert first["source_metadata"]["verification_status"] == "terverifikasi_api_opensource"
    assert first["source_metadata"]["api_source"]


def test_tadabbur_chat_returns_rag_grounded_reply(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    response = client.post(
        "/api/v1/tadabbur/chat",
        json={
            "messages": [
                {
                    "role": "user",
                    "content": "Saya kewalahan sama tugas kuliah dan sering overthinking.",
                }
            ],
            "top_k": 3,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "ringan"
    assert data["stop_self_reflection"] is False
    assert len(data["sources"]) >= 1
    assert data["reply"]


def test_tadabbur_chat_crisis_stops_generation_and_shows_help() -> None:
    response = client.post(
        "/api/v1/tadabbur/chat",
        json={
            "messages": [
                {"role": "user", "content": "Saya ingin mengakhiri hidup saya saja."}
            ]
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "krisis"
    assert data["stop_self_reflection"] is True
    assert data["generation_mode"] == "safety_guardrail"
    assert len(data["help_resources"]) >= 1


def test_education_and_help_directory_endpoints() -> None:
    edu_resp = client.get("/api/v1/education")
    help_resp = client.get("/api/v1/help-directory")
    assert edu_resp.status_code == 200
    assert len(edu_resp.json()) >= 1
    assert help_resp.status_code == 200
    assert len(help_resp.json()) >= 1
