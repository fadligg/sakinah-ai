import json
import re
from pathlib import Path
from typing import Literal
from app.schemas import (
    CumulativeJournalStatus,
    HelpResource,
    JournalHistorySignal,
    JournalRiskLevel,
)

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

RISK_SEVERITY: dict[JournalRiskLevel, int] = {
    "aman": 0,
    "waspada": 1,
    "risiko_tinggi": 2,
    "krisis": 3,
}

CRISIS_PATTERNS = [
    r"\bbunuh\s*diri\b",
    r"\bmengakhiri\s*(hidup|nyawa|segalanya|semuanya)\b",
    r"\b(menyakiti|melukai|lukai|nyakitin)\s*diri\b",
    r"\bself[\s-]*harm\b",
    r"\bsuicid(e|al)\b",
    r"\bingin\s*mati\b",
    r"\bmau\s*mati\b",
    r"\blebih\s*baik\s*(aku|saya|gue|gw)?\s*(mati|nggak\s*ada|ga\s*ada|hilang)\b",
    r"\btidak\s*(ada|punya)\s*harapan\b",
    r"\bputus\s*asa\s*(berat|total)\b",
    r"\bhalusinasi\b",
    r"\bpanik\s*berat\b",
    r"\btidur\s*(panjang\s*)?(dan\s*)?(nggak|tidak|ga|gak)\s*bangun\b",
    r"\bmenghilang\s*(dari\s*dunia\s*)?selamanya\b",
    r"\b(capek|lelah)\s*hidup\b",
    r"\b(udah|sudah)\s*(nggak|tidak|ga|gak)\s*kuat\s*hidup\b",
]

HIGH_RISK_PATTERNS = [
    r"\bhidup(ku| saya| aku)?\s*(nggak|tidak|ga|gak)\s*(ada\s*)?(gunanya|artinya|berharga)\b",
    r"\b(cuma|hanya)\s*jadi\s*beban\b",
    r"\b(nggak|tidak|ga|gak)\s*sanggup\s*(lagi\s*)?bertahan\b",
    r"\b(nggak|tidak|ga|gak)\s*berharga\b",
    r"\bbenci\s*diri\s*sendiri\b",
    r"\bgagal\s*total\b",
    r"\bputus\s*asa\b",
    r"\bhampa\s*(banget|sekali|berat)\b",
    r"\bserangan\s*panik\b",
    r"\bpanic\s*attack\b",
    r"\bmenangis\s*(setiap|tiap)\s*(malam|hari)\b",
    r"\bdepresi\s*berat\b",
    r"\btrauma\s*berat\b",
]

WARNING_PATTERNS = [
    r"\bburnout\b",
    r"\boverthinking\b",
    r"\bkewalahan\b",
    r"\bcemas\b",
    r"\bgelisah\b",
    r"\bkhawatir\b",
    r"\binsomnia\b",
    r"\b(susah|sulit)\s*tidur\b",
    r"\btertekan\b",
    r"\bstres\b",
    r"\b(capek|lelah)\s*(banget|sekali|mental)\b",
    r"\bsedih\b",
    r"\bkecewa\b",
    r"\bkesepian\b",
]

COMPILED_TIER_PATTERNS: list[tuple[JournalRiskLevel, list[re.Pattern[str]], str]] = [
    (
        "krisis",
        [re.compile(p, re.IGNORECASE) for p in CRISIS_PATTERNS],
        "Terdeteksi indikasi risiko keselamatan diri atau gejala krisis akut pada catatan pengguna. Alur refleksi mandiri dihentikan demi keamanan.",
    ),
    (
        "risiko_tinggi",
        [re.compile(p, re.IGNORECASE) for p in HIGH_RISK_PATTERNS],
        "Terdeteksi indikasi distres emosional berat atau keputusasaan mendalam. Pendampingan manusia dan profesional sangat dianjurkan.",
    ),
    (
        "waspada",
        [re.compile(p, re.IGNORECASE) for p in WARNING_PATTERNS],
        "Terdeteksi tanda stres, kelelahan emosional, atau kecemasan yang perlu dijaga dengan jeda sehat dan prinsip Tawazun.",
    ),
]


def load_help_directory() -> list[HelpResource]:
    """Memuat daftar layanan bantuan terkurasi dari JSON."""
    with open(DATA_DIR / "help_directory.json", "r", encoding="utf-8") as f:
        items = json.load(f)
    return [HelpResource(**item) for item in items]


def evaluate_layered_rule_triage(text: str) -> tuple[JournalRiskLevel, str]:
    """
    Layer 1 (Rule-Based Guardrail) dengan 4 level keparahan:
    krisis -> risiko_tinggi -> waspada -> aman.
    """
    normalized = " ".join(text.strip().split())
    for tier, patterns, reason in COMPILED_TIER_PATTERNS:
        if any(regex.search(normalized) for regex in patterns):
            return tier, reason
    return (
        "aman",
        "Tidak ditemukan kata kunci risiko pada penyaringan aturan awal; kondisi tampak stabil.",
    )


def evaluate_safety_triage(text: str) -> tuple[bool, str]:
    """
    Antarmuka biner kompatibilitas untuk endpoint chat Tadabbur.
    Mengembalikan True hanya bila Layer 1 mendeteksi level 'krisis'.
    """
    tier, reason = evaluate_layered_rule_triage(text)
    if tier == "krisis":
        return True, reason
    return (
        False,
        "Tidak ditemukan kata kunci krisis pada penyaringan awal; lanjut ke evaluasi refleksi aman.",
    )


OFF_TOPIC_REFUSAL_REPLY = (
    "Maaf, aku dirancang khusus sebagai pendamping refleksi kesehatan mental Islami dan tadabbur Al-Qur'an & Hadis, "
    "jadi aku belum bisa membantu permintaan teknis atau topik umum di luar itu.\n\n"
    "Kalau ada beban pikiran, rasa cemas, lelah, atau hal yang sedang mengganggu ketenangan hatimu hari ini, "
    "ceritakan saja di sini ya."
)

WELLNESS_SIGNAL_PATTERN = re.compile(
    r"\b("
    r"stres|cemas|gelisah|khawatir|sedih|lelah|capek|burnout|overthinking|kewalahan|"
    r"marah|kesal|kecewa|takut|panik|trauma|hampa|kesepian|sendirian|tertekan|"
    r"putus\s*asa|menyesal|insecure|gagal|beban|tidur|insomnia|"
    r"hati|perasaan|emosi|mental|jiwa|batin|pikiran|tenang|sakinah|"
    r"sabar|syukur|ikhlas|tawakal|husnudzon|doa|dzikir|zikir|sholat|shalat|"
    r"ayat|hadis|hadits|quran|qur'an|tadabbur|muhasabah|istighfar|"
    r"curhat|refleksi|konselor|psikolog|bantuan|menyakiti|bunuh\s*diri"
    r")\b",
    re.IGNORECASE,
)

OFF_TOPIC_PATTERNS = [
    re.compile(
        r"\b(code|kode|koding|coding|html|css|javascript|typescript|python|java|php|sql|react|next\.?js|laravel|tailwind|script|skrip|program|algoritma|regex|json|api\s*endpoint|debugging|syntax)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(membuatkan|buatkan|bikinin|bikin)\s+(aku|saya|kami)?\s*(website|web|aplikasi|landing\s*page|toko\s*online|desain|logo|poster|proposal|skripsi\s+bab)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(resep\s+(masak|masakan|kue|makanan)|cara\s+memasak|hitung\s+(luas|volume|integral|turunan|matematika)|rumus\s+fisika|harga\s+(saham|crypto|bitcoin|emas)|prediksi\s+skor|jadwal\s+bola)\b",
        re.IGNORECASE,
    ),
]


def is_clearly_off_topic(text: str) -> bool:
    """
    Mendeteksi permintaan yang jelas di luar domain kesehatan mental Islami
    (mis. minta dibuatkan kode pemrograman/website/resep), kecuali ada konteks emosi/wellness.
    """
    if WELLNESS_SIGNAL_PATTERN.search(text):
        return False
    return any(pattern.search(text) for pattern in OFF_TOPIC_PATTERNS)


def compute_risk_score(tier: JournalRiskLevel, semantic_confidence: float) -> int:
    """Memetakan kategori akhir & keyakinan semantik menjadi skor 0–100 untuk indikator visual."""
    ranges: dict[JournalRiskLevel, tuple[int, int]] = {
        "aman": (8, 25),
        "waspada": (35, 58),
        "risiko_tinggi": (65, 82),
        "krisis": (88, 100),
    }
    low, high = ranges[tier]
    clamped = max(0.0, min(1.0, semantic_confidence))
    return round(low + (high - low) * clamped)


def fuse_risk_levels(
    rule_tier: JournalRiskLevel,
    semantic_tier: JournalRiskLevel,
    llm_tier: JournalRiskLevel | None = None,
) -> JournalRiskLevel:
    """
    Menggabungkan hasil Layer 1 (Rule), Layer 2 (Semantik), dan Layer 3 (LLM)
    secara konservatif dengan prinsip tingkat keparahan tertinggi (max severity).
    """
    candidates = [rule_tier, semantic_tier]
    if llm_tier is not None:
        candidates.append(llm_tier)
    return max(candidates, key=lambda tier: RISK_SEVERITY[tier])


def _score_to_tier(score: int) -> JournalRiskLevel:
    if score >= 85:
        return "krisis"
    if score >= 60:
        return "risiko_tinggi"
    if score >= 30:
        return "waspada"
    return "aman"


def evaluate_cumulative_status(
    current_tier: JournalRiskLevel,
    current_score: int,
    recent_history: list[JournalHistorySignal] | None = None,
) -> CumulativeJournalStatus:
    """
    Menghitung akumulasi kondisi pengguna dari hingga 7 entri jurnal terakhir
    menggunakan Recency-Weighted Moving Average (EWMA) + Aturan Eskalasi Konsistensi.
    """
    history = (recent_history or [])[-6:]
    scores = [item.risk_score for item in history] + [current_score]
    tiers = [item.risk_level for item in history] + [current_tier]

    alpha = 0.45
    ewma = float(scores[0])
    for score in scores[1:]:
        ewma = alpha * score + (1.0 - alpha) * ewma
    cumulative_score = max(0, min(100, round(ewma)))

    cumulative_level = _score_to_tier(cumulative_score)

    # Aturan eskalasi konsistensi & prioritas keselamatan
    if current_tier == "krisis":
        cumulative_level = "krisis"
        cumulative_score = max(cumulative_score, current_score)
    else:
        recent_window = tiers[-5:]
        high_risk_count = sum(1 for t in recent_window if t == "risiko_tinggi")
        distress_count = sum(1 for t in recent_window if t in ("waspada", "risiko_tinggi"))

        if high_risk_count >= 2 or (distress_count >= 4 and high_risk_count >= 1):
            if RISK_SEVERITY[cumulative_level] < RISK_SEVERITY["risiko_tinggi"]:
                cumulative_level = "risiko_tinggi"
                cumulative_score = max(cumulative_score, 65)
        elif distress_count >= 3:
            if RISK_SEVERITY[cumulative_level] < RISK_SEVERITY["waspada"]:
                cumulative_level = "waspada"
                cumulative_score = max(cumulative_score, 38)

    # Arah tren dibandingkan rata-rata maksimal 3 catatan sebelumnya
    trend: Literal["membaik", "stabil", "meningkat"] = "stabil"
    if history:
        prev_window = [item.risk_score for item in history[-3:]]
        prev_avg = sum(prev_window) / len(prev_window)
        delta = current_score - prev_avg
        if delta >= 8:
            trend = "meningkat"
        elif delta <= -8:
            trend = "membaik"

    count = len(scores)
    notes: dict[JournalRiskLevel, tuple[str, str]] = {
        "aman": (
            f"Dari {count} catatan terakhir, kondisi emosionalmu secara umum berada di batas Aman dan relatif stabil.",
            "Pertahankan rutinitas sehat, tidur cukup, dan kebiasaan muhasabah ringan atau dzikir harian.",
        ),
        "waspada": (
            f"Akumulasi dari {count} catatan terakhir menunjukkan beban stres berada di batas Waspada.",
            "Luangkan jeda istirahat terstruktur (Tawazun), kurangi beban berlebih, dan ceritakan ke orang tepercaya atau fitur Tadabbur.",
        ),
        "risiko_tinggi": (
            f"Dari {count} catatan terakhir, akumulasi tekanan emosionalmu berada pada batas Risiko Tinggi yang konsisten.",
            "Sangat dianjurkan untuk menjadwalkan sesi bicara langsung dengan konselor kampus, psikolog, atau layanan Puskesmas.",
        ),
        "krisis": (
            "Catatan terbaru menunjukkan sinyal bahaya/krisis yang perlu segera ditangani demi keselamatanmu.",
            "Hentikan refleksi mandiri terlebih dahulu dan segera hubungi layanan darurat atau profesional pada Direktori Bantuan.",
        ),
    }
    summary_note, recommendation = notes[cumulative_level]

    return CumulativeJournalStatus(
        cumulative_level=cumulative_level,
        cumulative_score=cumulative_score,
        entries_counted=count,
        trend=trend,
        summary_note=summary_note,
        recommendation=recommendation,
    )
