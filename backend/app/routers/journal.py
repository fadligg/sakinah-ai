from fastapi import APIRouter
from app.schemas import JournalAnalyzeRequest, JournalAnalyzeResponse
from app.services.llm_service import analyze_journal_with_llm
from app.services.safety_guardrails import evaluate_safety_triage, load_help_directory

router = APIRouter(prefix="/api/v1/journal", tags=["Journal & Triage"])

DISCLAIMER_SAFE = (
    "Hasil ini adalah pendamping refleksi mandiri berbasis nilai Islam, "
    "bukan diagnosis klinis, terapi, atau pengganti psikolog/psikiater."
)
DISCLAIMER_CRISIS = (
    "Sakinah-AI bukan layanan krisis medis. Segera hubungi konselor kampus, "
    "psikolog, Puskesmas, atau layanan darurat terdekat."
)
CRISIS_EMPATHIC_MESSAGE = (
    "Terima kasih sudah berani menuliskan apa yang kamu rasakan. "
    "Kondisi yang kamu alami saat ini penting dan layak mendapatkan dukungan langsung dari manusia dan tenaga profesional. "
    "Kamu tidak harus menanggung ini sendirian—silakan hubungi salah satu layanan bantuan di bawah ini."
)


def _build_crisis_response(reason: str) -> JournalAnalyzeResponse:
    return JournalAnalyzeResponse(
        risk_level="krisis",
        triage_reason=reason,
        stop_self_reflection=True,
        analysis_card=None,
        empathic_message=CRISIS_EMPATHIC_MESSAGE,
        help_resources=load_help_directory(),
        suggested_tadabbur_query=None,
        disclaimer=DISCLAIMER_CRISIS,
    )


@router.post("/analyze", response_model=JournalAnalyzeResponse)
async def analyze_journal(payload: JournalAnalyzeRequest) -> JournalAnalyzeResponse:
    """
    Menganalisis teks jurnal muhasabah melalui dua lapis keselamatan:
    1) Pre-filter aturan krisis (safety_guardrails)
    2) LLM Triage & Reframing terstruktur
    """
    is_crisis, reason = evaluate_safety_triage(payload.text)
    if is_crisis:
        return _build_crisis_response(reason)

    llm_result = await analyze_journal_with_llm(payload.text, payload.mood_hint)
    if llm_result.get("risk_level") == "krisis":
        return _build_crisis_response(llm_result.get("triage_reason", reason))

    return JournalAnalyzeResponse(
        risk_level="ringan",
        triage_reason=llm_result["triage_reason"],
        stop_self_reflection=False,
        analysis_card=llm_result["analysis_card"],
        empathic_message=None,
        help_resources=[],
        suggested_tadabbur_query=llm_result.get("suggested_tadabbur_query"),
        disclaimer=DISCLAIMER_SAFE,
    )
