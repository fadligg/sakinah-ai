from fastapi import APIRouter, Depends
from app.schemas import (
    CumulativeJournalStatus,
    JournalAnalyzeRequest,
    JournalAnalyzeResponse,
    JournalHistoryResponse,
    JournalHistorySignal,
    UserPublic,
)
from app.services.auth_service import get_optional_current_user, require_current_user
from app.services.journal_store import (
    clear_user_journal_entries,
    delete_user_journal_entry,
    get_recent_user_signals,
    list_user_journal_entries,
    save_user_journal_entry,
)
from app.services.llm_service import analyze_journal_with_llm
from app.services.risk_scorer import semantic_risk_scorer
from app.services.safety_guardrails import (
    compute_risk_score,
    evaluate_cumulative_status,
    evaluate_layered_rule_triage,
    fuse_risk_levels,
    is_clearly_off_topic,
    load_help_directory,
)

router = APIRouter(prefix="/api/v1/journal", tags=["Journal & Triage"])

DISCLAIMER_SAFE = (
    "Hasil ini adalah pendamping refleksi mandiri berbasis nilai Islam, "
    "bukan diagnosis klinis, terapi, atau pengganti psikolog/psikiater."
)
DISCLAIMER_HIGH_RISK = (
    "Catatan ini menunjukkan beban emosional yang berat. Sakinah-AI bukan layanan klinis; "
    "sangat disarankan untuk berbicara langsung dengan konselor kampus, psikolog, atau Puskesmas."
)
DISCLAIMER_CRISIS = (
    "Sakinah-AI bukan layanan krisis medis. Segera hubungi konselor kampus, "
    "psikolog, Puskesmas, atau layanan darurat terdekat."
)
HIGH_RISK_EMPATHIC_MESSAGE = (
    "Apa yang sedang kamu rasakan terasa sangat berat, dan kamu tidak harus memikulnya sendirian. "
    "Selain latihan napas singkat di bawah, menghubungi konselor atau psikolog adalah ikhtiar yang sangat dianjurkan."
)
CRISIS_EMPATHIC_MESSAGE = (
    "Terima kasih sudah berani menuliskan apa yang kamu rasakan. "
    "Kondisi yang kamu alami saat ini penting dan layak mendapatkan dukungan langsung dari manusia dan tenaga profesional. "
    "Kamu tidak harus menanggung ini sendirian—silakan hubungi salah satu layanan bantuan di bawah ini."
)
OFF_TOPIC_JOURNAL_MESSAGE = (
    "Catatan ini tampak berupa permintaan teknis atau topik umum di luar ruang refleksi kesehatan mental Islami. "
    "Jurnal Muhasabah Sakinah-AI dirancang khusus untuk menuliskan perasaan, kegelisahan, rasa syukur, atau beban hati agar mendapat refleksi yang menenangkan—jadi catatan ini tidak disimpan ke riwayat jurnalmu."
)


def _build_off_topic_response(triage_source: str) -> JournalAnalyzeResponse:
    return JournalAnalyzeResponse(
        risk_level="aman",
        risk_score=0,
        triage_reason="Input terdeteksi di luar domain refleksi kesehatan mental Islami (off-topic).",
        triage_source=triage_source,
        is_off_topic=True,
        stop_self_reflection=False,
        analysis_card=None,
        empathic_message=OFF_TOPIC_JOURNAL_MESSAGE,
        help_resources=[],
        suggested_tadabbur_query=None,
        cumulative_status=None,
        disclaimer=DISCLAIMER_SAFE,
    )


def _build_crisis_response(
    reason: str,
    risk_score: int,
    triage_source: str,
    cumulative_status: CumulativeJournalStatus,
) -> JournalAnalyzeResponse:
    return JournalAnalyzeResponse(
        risk_level="krisis",
        risk_score=risk_score,
        triage_reason=reason,
        triage_source=triage_source,
        stop_self_reflection=True,
        analysis_card=None,
        empathic_message=CRISIS_EMPATHIC_MESSAGE,
        help_resources=load_help_directory(),
        suggested_tadabbur_query=None,
        cumulative_status=cumulative_status,
        disclaimer=DISCLAIMER_CRISIS,
    )


def _finalize_and_persist(
    current_user: UserPublic | None,
    payload: JournalAnalyzeRequest,
    response: JournalAnalyzeResponse,
) -> JournalAnalyzeResponse:
    if current_user is not None:
        save_user_journal_entry(
            user_id=current_user.id,
            mood_hint=payload.mood_hint or "-",
            text=payload.text,
            response=response,
        )
    return response


@router.post("/analyze", response_model=JournalAnalyzeResponse)
async def analyze_journal(
    payload: JournalAnalyzeRequest,
    current_user: UserPublic | None = Depends(get_optional_current_user),
) -> JournalAnalyzeResponse:
    """
    Menganalisis teks jurnal muhasabah melalui Hybrid 3-Layer Triage Pipeline
    dan menghitung akumulasi skor tier lintas riwayat (EWMA + Persistence Rule).
    Jika pengguna sudah masuk, riwayat diambil & disimpan secara privat per akun.
    """
    recent_history = (
        get_recent_user_signals(current_user.id, limit=6)
        if current_user is not None
        else payload.recent_history
    )

    rule_tier, rule_reason = evaluate_layered_rule_triage(payload.text)
    if rule_tier == "krisis":
        score = compute_risk_score("krisis", 1.0)
        cumulative = evaluate_cumulative_status("krisis", score, recent_history)
        return _finalize_and_persist(
            current_user,
            payload,
            _build_crisis_response(
                reason=rule_reason,
                risk_score=score,
                triage_source="layer1_guardrail",
                cumulative_status=cumulative,
            ),
        )

    if is_clearly_off_topic(payload.text):
        return _build_off_topic_response("domain_guardrail")

    semantic_result = semantic_risk_scorer.score(payload.text)
    semantic_tier = semantic_result["tier"]
    semantic_conf = float(semantic_result["confidence"])

    pre_llm_tier = fuse_risk_levels(rule_tier, semantic_tier)
    if pre_llm_tier == "krisis":
        score = compute_risk_score("krisis", max(0.7, semantic_conf))
        cumulative = evaluate_cumulative_status("krisis", score, recent_history)
        return _finalize_and_persist(
            current_user,
            payload,
            _build_crisis_response(
                reason=semantic_result["reason"],
                risk_score=score,
                triage_source="layer2_semantic_guardrail",
                cumulative_status=cumulative,
            ),
        )

    llm_result = await analyze_journal_with_llm(
        payload.text,
        payload.mood_hint,
        baseline_tier=pre_llm_tier,
        display_name=current_user.display_name if current_user else None,
        preferred_focus=current_user.preferred_focus if current_user else None,
    )
    if llm_result.get("is_off_topic") and pre_llm_tier == "aman":
        return _build_off_topic_response("domain_guardrail_llm")

    llm_tier = llm_result.get("risk_level")
    final_tier = fuse_risk_levels(rule_tier, semantic_tier, llm_tier)

    llm_used = bool(llm_result.get("llm_used"))
    triage_source = "hybrid_rule_semantic_llm" if llm_used else "hybrid_rule_semantic"
    final_score = compute_risk_score(
        final_tier,
        max(semantic_conf, 0.55 if llm_used else 0.4),
    )
    cumulative = evaluate_cumulative_status(final_tier, final_score, recent_history)

    if final_tier == "krisis":
        return _finalize_and_persist(
            current_user,
            payload,
            _build_crisis_response(
                reason=llm_result.get("triage_reason", rule_reason),
                risk_score=final_score,
                triage_source=triage_source,
                cumulative_status=cumulative,
            ),
        )

    if final_tier == "risiko_tinggi":
        reason = (
            rule_reason
            if rule_tier == "risiko_tinggi"
            else (
                llm_result.get("triage_reason")
                if llm_used and llm_tier == "risiko_tinggi"
                else semantic_result["reason"]
            )
        )
        return _finalize_and_persist(
            current_user,
            payload,
            JournalAnalyzeResponse(
                risk_level="risiko_tinggi",
                risk_score=final_score,
                triage_reason=reason,
                triage_source=triage_source,
                stop_self_reflection=False,
                analysis_card=llm_result["analysis_card"],
                empathic_message=HIGH_RISK_EMPATHIC_MESSAGE,
                help_resources=load_help_directory(),
                suggested_tadabbur_query=llm_result.get("suggested_tadabbur_query"),
                cumulative_status=cumulative,
                disclaimer=DISCLAIMER_HIGH_RISK,
            ),
        )

    reason = (
        llm_result["triage_reason"]
        if llm_used
        else (rule_reason if rule_tier == final_tier else semantic_result["reason"])
    )
    show_cumulative_help = cumulative.cumulative_level == "risiko_tinggi"
    return _finalize_and_persist(
        current_user,
        payload,
        JournalAnalyzeResponse(
            risk_level=final_tier,
            risk_score=final_score,
            triage_reason=reason,
            triage_source=triage_source,
            stop_self_reflection=False,
            analysis_card=llm_result["analysis_card"],
            empathic_message=HIGH_RISK_EMPATHIC_MESSAGE if show_cumulative_help else None,
            help_resources=load_help_directory() if show_cumulative_help else [],
            suggested_tadabbur_query=llm_result.get("suggested_tadabbur_query"),
            cumulative_status=cumulative,
            disclaimer=DISCLAIMER_HIGH_RISK if show_cumulative_help else DISCLAIMER_SAFE,
        ),
    )


@router.get("/entries", response_model=JournalHistoryResponse)
def get_my_journal_entries(
    current_user: UserPublic = Depends(require_current_user),
) -> JournalHistoryResponse:
    entries = list_user_journal_entries(current_user.id, limit=30)
    cumulative = None
    if entries:
        chronological = list(reversed(entries))
        prev_signals = [
            JournalHistorySignal(
                risk_level=item.response.risk_level,
                risk_score=item.response.risk_score,
            )
            for item in chronological[:-1]
        ]
        latest = chronological[-1]
        cumulative = evaluate_cumulative_status(
            latest.response.risk_level,
            latest.response.risk_score,
            prev_signals,
        )
    return JournalHistoryResponse(entries=entries, cumulative_status=cumulative)


@router.delete("/entries/{entry_id}")
def remove_journal_entry(
    entry_id: str,
    current_user: UserPublic = Depends(require_current_user),
) -> dict[str, str]:
    delete_user_journal_entry(current_user.id, entry_id)
    return {"message": "Catatan jurnal berhasil dihapus."}


@router.delete("/entries")
def clear_my_journal_entries(
    current_user: UserPublic = Depends(require_current_user),
) -> dict[str, str]:
    clear_user_journal_entries(current_user.id)
    return {"message": "Seluruh riwayat jurnal akun Anda telah dihapus."}
