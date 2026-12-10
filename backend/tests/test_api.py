import pytest
from fastapi.testclient import TestClient
from app.config import settings
from app.database import init_db
from app.main import app
from app.services.auth_service import auth_rate_limiter

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_test_db(tmp_path, monkeypatch):
    test_db = tmp_path / "test_sakinah.db"
    monkeypatch.setattr(settings, "db_path", str(test_db))
    auth_rate_limiter.reset()
    init_db()
    yield
    client.cookies.clear()


def test_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_journal_safe_reflection_returns_aman(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")
    response = client.post(
        "/api/v1/journal/analyze",
        json={
            "text": "Alhamdulillah hari ini berjalan cukup tenang dan saya bersyukur bisa menyelesaikan jadwal dengan baik.",
            "mood_hint": "tenang",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "aman"
    assert 0 <= data["risk_score"] <= 30
    assert data["stop_self_reflection"] is False
    assert data["analysis_card"] is not None
    assert data["help_resources"] == []
    assert "bukan diagnosis" in data["disclaimer"].lower()


def test_journal_moderate_stress_returns_waspada(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")
    response = client.post(
        "/api/v1/journal/analyze",
        json={
            "text": "Hari ini saya merasa lelah karena tugas kuliah menumpuk dan agak cemas.",
            "mood_hint": "lelah",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "waspada"
    assert 30 <= data["risk_score"] <= 60
    assert data["stop_self_reflection"] is False
    assert data["analysis_card"] is not None
    assert "bukan diagnosis" in data["disclaimer"].lower()


def test_journal_high_risk_returns_risiko_tinggi_with_help(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")
    response = client.post(
        "/api/v1/journal/analyze",
        json={
            "text": "Saya merasa hidup ini tidak ada gunanya dan diri saya cuma jadi beban keluarga.",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "risiko_tinggi"
    assert 60 <= data["risk_score"] <= 85
    assert data["stop_self_reflection"] is False
    assert data["analysis_card"] is not None
    assert data["empathic_message"] is not None
    assert len(data["help_resources"]) >= 1


def test_journal_conservative_fusion_prevents_llm_downgrade(monkeypatch) -> None:
    async def fake_llm(
        text: str,
        mood_hint: str | None = None,
        baseline_tier: str = "aman",
        **kwargs,
    ) -> dict:
        from app.schemas import AnalysisCard

        return {
            "risk_level": "aman",
            "triage_reason": "Mock LLM mencoba menurunkan kategori.",
            "llm_used": True,
            "analysis_card": AnalysisCard(
                primary_emotion="Sedih",
                thought_pattern="Berat",
                islamic_reframing="Lembut",
                tafakkur_guide="Napas pelan",
            ),
            "suggested_tadabbur_query": "sabar",
        }

    monkeypatch.setattr("app.routers.journal.analyze_journal_with_llm", fake_llm)
    response = client.post(
        "/api/v1/journal/analyze",
        json={"text": "Rasanya benci diri sendiri dan tidak sanggup lagi bertahan."},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "risiko_tinggi"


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
    assert data["risk_score"] >= 85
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
    assert "**" not in data["reply"]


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


def test_tadabbur_chat_refuses_off_topic_coding_request() -> None:
    response = client.post(
        "/api/v1/tadabbur/chat",
        json={
            "messages": [
                {"role": "user", "content": "berikan aku code html untuk website"}
            ]
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["stop_self_reflection"] is False
    assert data["generation_mode"] == "safety_guardrail"
    assert data["sources"] == []
    assert "<!doctype" not in data["reply"].lower()


def test_tadabbur_chat_allows_tech_stress_reflection(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    response = client.post(
        "/api/v1/tadabbur/chat",
        json={
            "messages": [
                {
                    "role": "user",
                    "content": "Skripsi bikin website HTML error terus, saya jadi cemas dan kewalahan.",
                }
            ]
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["sources"]) >= 1
    assert data["generation_mode"] == "rag_composer_lokal"


def test_tadabbur_chat_handles_llm_out_of_scope_token(monkeypatch) -> None:
    async def fake_llm(*args, **kwargs):
        return (
            "[OUT_OF_SCOPE] Maaf, aku hanya melayani refleksi kesehatan mental Islami.",
            "free_llm_api",
        )

    monkeypatch.setattr("app.services.tadabbur_chat_service._call_llm_with_rag", fake_llm)
    response = client.post(
        "/api/v1/tadabbur/chat",
        json={
            "messages": [
                {"role": "user", "content": "Siapa juara piala dunia tahun 2022?"}
            ]
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["generation_mode"] == "safety_guardrail"
    assert data["sources"] == []
    assert "[OUT_OF_SCOPE]" not in data["reply"]


def test_education_and_help_directory_endpoints() -> None:
    edu_resp = client.get("/api/v1/education")
    help_resp = client.get("/api/v1/help-directory")
    assert edu_resp.status_code == 200
    assert len(edu_resp.json()) >= 1
    assert help_resp.status_code == 200
    assert len(help_resp.json()) >= 1


def test_journal_cumulative_ewma_stays_aman_for_repeated_safe_entries(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")
    response = client.post(
        "/api/v1/journal/analyze",
        json={
            "text": "Alhamdulillah hari ini berjalan tenang dan cukup bersyukur.",
            "recent_history": [
                {"risk_level": "aman", "risk_score": 16},
                {"risk_level": "aman", "risk_score": 18},
                {"risk_level": "aman", "risk_score": 15},
                {"risk_level": "aman", "risk_score": 17},
            ],
        },
    )
    assert response.status_code == 200
    cum = response.json()["cumulative_status"]
    assert cum["cumulative_level"] == "aman"
    assert cum["cumulative_score"] < 30
    assert cum["entries_counted"] == 5
    assert cum["trend"] == "stabil"


def test_journal_cumulative_escalates_persistent_high_risk_and_shows_help(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")
    response = client.post(
        "/api/v1/journal/analyze",
        json={
            "text": "Tugas menumpuk bikin agak cemas dan lelah hari ini.",
            "recent_history": [
                {"risk_level": "risiko_tinggi", "risk_score": 72},
                {"risk_level": "risiko_tinggi", "risk_score": 74},
            ],
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "waspada"
    cum = data["cumulative_status"]
    assert cum["cumulative_level"] == "risiko_tinggi"
    assert cum["trend"] == "membaik"
    assert len(data["help_resources"]) >= 1


def test_auth_register_login_personalization_and_isolation(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")

    # Weak password rejected
    weak_resp = client.post(
        "/api/v1/auth/register",
        json={
            "display_name": "Alya",
            "email": "alya@example.com",
            "password": "passwordonly",
        },
    )
    assert weak_resp.status_code == 422

    # Valid registration sets HttpOnly cookie and omits password_hash
    reg_a = client.post(
        "/api/v1/auth/register",
        json={
            "display_name": "Alya",
            "email": "Alya@Example.com",
            "password": "Sakinah123",
        },
    )
    assert reg_a.status_code == 201
    user_a = reg_a.json()["user"]
    assert user_a["email"] == "alya@example.com"
    assert "password_hash" not in user_a
    assert settings.session_cookie_name in reg_a.cookies

    # Duplicate email returns 409
    dup_resp = client.post(
        "/api/v1/auth/register",
        json={
            "display_name": "Alya2",
            "email": "alya@example.com",
            "password": "Sakinah123",
        },
    )
    assert dup_resp.status_code == 409

    # Personalized journal entry & Tadabbur chat greet User A by display_name
    j1 = client.post(
        "/api/v1/journal/analyze",
        json={"text": "Skripsi menumpuk dan saya merasa kewalahan serta cemas."},
    )
    assert j1.status_code == 200
    assert "Alya" in j1.json()["analysis_card"]["islamic_reframing"]

    chat_a = client.post(
        "/api/v1/tadabbur/chat",
        json={"messages": [{"role": "user", "content": "Saya merasa kewalahan dan cemas."}]},
    )
    assert chat_a.status_code == 200
    assert "Alya" in chat_a.json()["reply"]

    hist_a = client.get("/api/v1/journal/entries")
    assert hist_a.status_code == 200
    assert len(hist_a.json()["entries"]) == 1
    entry_a_id = hist_a.json()["entries"][0]["id"]

    # Logout and register User B — verify strict data isolation & IDOR protection
    client.post("/api/v1/auth/logout")
    assert client.get("/api/v1/auth/me").status_code == 401

    reg_b = client.post(
        "/api/v1/auth/register",
        json={
            "display_name": "Raka",
            "email": "raka@example.com",
            "password": "RakaPass99",
        },
    )
    assert reg_b.status_code == 201
    hist_b = client.get("/api/v1/journal/entries")
    assert hist_b.status_code == 200
    assert hist_b.json()["entries"] == []

    # User B cannot delete User A's journal entry (IDOR protection)
    idor_del = client.delete(f"/api/v1/journal/entries/{entry_a_id}")
    assert idor_del.status_code == 404

    # Tampered session cookie rejected
    client.cookies.set(settings.session_cookie_name, "tampered.tokenvalue")
    assert client.get("/api/v1/auth/me").status_code == 401

    # Login anti-enumeration returns generic 401
    client.cookies.clear()
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "unknown@example.com", "password": "Wrong123"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["detail"] == "Email atau kata sandi salah."

    # User A logs back in, updates preferences, and deletes account cleanly
    ok_login = client.post(
        "/api/v1/auth/login",
        json={"email": "alya@example.com", "password": "Sakinah123"},
    )
    assert ok_login.status_code == 200

    pref_resp = client.patch(
        "/api/v1/auth/preferences",
        json={"display_name": "Kak Alya"},
    )
    assert pref_resp.status_code == 200
    assert pref_resp.json()["display_name"] == "Kak Alya"
    assert "preferred_focus" not in pref_resp.json()

    del_acc = client.delete("/api/v1/auth/me")
    assert del_acc.status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 401
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "alya@example.com", "password": "Sakinah123"},
        ).status_code
        == 401
    )


def test_auth_rate_limiting_blocks_excessive_attempts() -> None:
    auth_rate_limiter.reset()
    for _ in range(15):
        resp = client.post(
            "/api/v1/auth/login",
            json={"email": "nobody@example.com", "password": "WrongPassword1"},
        )
        assert resp.status_code == 401

    blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "WrongPassword1"},
    )
    assert blocked.status_code == 429


def test_journal_rejects_off_topic_coding_and_does_not_persist(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")

    client.post(
        "/api/v1/auth/register",
        json={
            "display_name": "Budi",
            "email": "budi@example.com",
            "password": "BudiPass123",
        },
    )

    resp = client.post(
        "/api/v1/journal/analyze",
        json={"text": "bisakah kamu membuatkan aku kode html untuk warungku"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_off_topic"] is True
    assert data["analysis_card"] is None
    assert data["empathic_message"]

    # Ensure off-topic prompt was NOT saved to the user's journal history
    hist = client.get("/api/v1/journal/entries")
    assert hist.status_code == 200
    assert hist.json()["entries"] == []


def test_journal_handles_llm_is_off_topic_flag(monkeypatch) -> None:
    async def fake_off_topic_llm(*args, **kwargs):
        from app.schemas import AnalysisCard

        return {
            "is_off_topic": True,
            "risk_level": "aman",
            "triage_reason": "Permintaan resep masakan",
            "llm_used": True,
            "analysis_card": AnalysisCard(
                primary_emotion="-",
                thought_pattern="-",
                islamic_reframing="-",
                tafakkur_guide="-",
            ),
            "suggested_tadabbur_query": "tenang",
        }

    monkeypatch.setattr("app.routers.journal.analyze_journal_with_llm", fake_off_topic_llm)
    resp = client.post(
        "/api/v1/journal/analyze",
        json={"text": "Tolong jelaskan sejarah penemuan listrik secara singkat."},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_off_topic"] is True
    assert data["analysis_card"] is None


def test_postgres_sql_adaptation_and_production_guards(monkeypatch) -> None:
    from app.database import adapt_sql, is_postgres_configured
    from app.services.auth_service import _get_signing_secret

    assert adapt_sql("SELECT * FROM users WHERE email = ?", True) == "SELECT * FROM users WHERE email = %s"
    assert adapt_sql("SELECT * FROM users WHERE email = ?", False) == "SELECT * FROM users WHERE email = ?"

    monkeypatch.setattr(settings, "database_url", "postgresql://postgres:pw@host:6543/postgres")
    assert is_postgres_configured() is True
    monkeypatch.setattr(settings, "database_url", "")
    assert is_postgres_configured() is False

    # Production blocks /tadabbur/sync and requires AUTH_SECRET_KEY
    monkeypatch.setattr(settings, "app_env", "production")
    sync_resp = client.post("/api/v1/tadabbur/sync")
    assert sync_resp.status_code == 403

    monkeypatch.setattr(settings, "auth_secret_key", "")
    with pytest.raises(RuntimeError):
        _get_signing_secret()


def test_tadabbur_chat_persistence_isolation_and_clear(monkeypatch) -> None:
    monkeypatch.setattr(settings, "enable_free_keyless_llm", False)
    monkeypatch.setattr(settings, "llm_api_key", "")

    # Unauthenticated history endpoint requires login
    assert client.get("/api/v1/tadabbur/history").status_code == 401

    # User A registers & sends a chat message
    client.post(
        "/api/v1/auth/register",
        json={
            "display_name": "Nadia",
            "email": "nadia@example.com",
            "password": "NadiaPass123",
        },
    )
    chat_resp = client.post(
        "/api/v1/tadabbur/chat",
        json={"messages": [{"role": "user", "content": "Saya merasa cemas soal masa depan."}]},
    )
    assert chat_resp.status_code == 200

    hist_a = client.get("/api/v1/tadabbur/history")
    assert hist_a.status_code == 200
    msgs = hist_a.json()["messages"]
    assert len(msgs) == 2
    assert msgs[0]["role"] == "user"
    assert msgs[1]["role"] == "assistant"
    assert "Nadia" in msgs[1]["content"]
    assert len(msgs[1]["sources"]) >= 1

    # User B cannot see User A's chat history
    client.post("/api/v1/auth/logout")
    client.post(
        "/api/v1/auth/register",
        json={
            "display_name": "Fajar",
            "email": "fajar@example.com",
            "password": "FajarPass123",
        },
    )
    hist_b = client.get("/api/v1/tadabbur/history")
    assert hist_b.status_code == 200
    assert hist_b.json()["messages"] == []

    # User A logs back in and clears chat history
    client.post(
        "/api/v1/auth/login",
        json={"email": "nadia@example.com", "password": "NadiaPass123"},
    )
    del_resp = client.delete("/api/v1/tadabbur/history")
    assert del_resp.status_code == 200
    assert client.get("/api/v1/tadabbur/history").json()["messages"] == []
