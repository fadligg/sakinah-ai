import json
import re
from pathlib import Path
from app.schemas import HelpResource

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

CRISIS_PATTERNS = [
    r"\bbunuh\s*diri\b",
    r"\bmengakhiri\s*(hidup|nyawa|segalanya)\b",
    r"\bmenyakiti\s*diri\b",
    r"\blukai\s*diri\b",
    r"\bself[\s-]*harm\b",
    r"\bsuicid(e|al)\b",
    r"\bingin\s*mati\b",
    r"\bmau\s*mati\b",
    r"\blebih\s*baik\s*(aku|saya)?\s*mati\b",
    r"\btidak\s*(ada|punya)\s*harapan\b",
    r"\bputus\s*asa\s*(berat|total)\b",
    r"\bhalusinasi\b",
    r"\bpanik\s*berat\b",
]

COMPILED_CRISIS_REGEX = [re.compile(pattern, re.IGNORECASE) for pattern in CRISIS_PATTERNS]


def load_help_directory() -> list[HelpResource]:
    """Memuat daftar layanan bantuan terkurasi dari JSON."""
    with open(DATA_DIR / "help_directory.json", "r", encoding="utf-8") as f:
        items = json.load(f)
    return [HelpResource(**item) for item in items]


def evaluate_safety_triage(text: str) -> tuple[bool, str]:
    """
    Lapisan keselamatan awal (Layer 1 Rule-Based).
    Mengembalikan (is_crisis, reason) secara konservatif.
    """
    normalized = " ".join(text.strip().split())
    for regex in COMPILED_CRISIS_REGEX:
        if regex.search(normalized):
            return (
                True,
                "Terdeteksi indikasi risiko keselamatan diri atau gejala berat pada catatan pengguna. Alur refleksi mandiri dihentikan demi keamanan.",
            )
    return (
        False,
        "Tidak ditemukan kata kunci krisis pada penyaringan awal; lanjut ke evaluasi refleksi aman.",
    )
