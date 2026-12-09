import json
import httpx
from app.config import settings
from app.schemas import AnalysisCard, JournalRiskLevel

VALID_RISK_LEVELS: set[str] = {"aman", "waspada", "risiko_tinggi", "krisis"}

SYSTEM_PROMPT = """Kamu adalah Sakinah-AI, pendamping edukasi dan refleksi kesehatan mental berbasis nilai Islam (Tazkiyatun Nafs, Qaulan Maisura, Tawazun).
ATURAN WAJIB:
1. Kamu BUKAN psikolog, psikiater, atau layanan krisis. DILARANG mendiagnosis gangguan mental atau memberi label klinis.
2. DILARANG menyalahkan pengguna atau menyamakan masalah kesehatan mental dengan kurangnya iman.
3. Gunakan bahasa Indonesia yang empatik, lembut, menenangkan, dan tidak menghakimi (Qaulan Maisura).
4. JANGAN mengarang teks Arab ayat atau hadis.
5. BATASAN DOMAIN (WAJIB): Jika teks pengguna BUKAN catatan refleksi diri/emosi/curhat kesehatan mental (misalnya meminta dibuatkan kode HTML/pemrograman, website, tugas teknis, resep masakan, hitungan, atau tanya jawab umum tanpa muatan emosi), set "is_off_topic": true dan JANGAN beri instruksi teknis pada "islamic_reframing" maupun "tafakkur_guide".
6. Klasifikasikan "risk_level" ke dalam tepat 4 kategori berikut (bedakan hiperbola/kiasan sehari-hari vs distres nyata):
   - "aman": Refleksi harian, syukur, evaluasi diri sehat, atau keluhan ringan biasa tanpa tanda distres berarti.
   - "waspada": Stres akademik/kerja, burnout, overthinking, susah tidur, atau sedih/cemas sedang.
   - "risiko_tinggi": Distres berat, keputusasaan mendalam, merasa tidak berharga/jadi beban, isolasi atau panik berat (tanpa niat menyakiti diri eksplisit).
   - "krisis": Indikasi menyakiti diri (self-harm), ide/niat bunuh diri (eksplisit maupun tersirat), halusinasi, atau krisis keselamatan akut.
7. Jika "risk_level" = "risiko_tinggi", buat "islamic_reframing" & "tafakkur_guide" sangat lembut, validatif, dan fokus grounding napas (tanpa nasihat berat).
8. Keluarkan HANYA JSON valid dengan struktur:
{
  "is_off_topic": false,
  "risk_level": "aman" | "waspada" | "risiko_tinggi" | "krisis",
  "triage_reason": "penjelasan singkat alasan klasifikasi",
  "primary_emotion": "emosi utama",
  "thought_pattern": "kemungkinan pola pikir non-klinis",
  "islamic_reframing": "reframing Islami (husnudzon/tawakal/qada & qadar)",
  "tafakkur_guide": "panduan pernapasan sadar atau langkah tenang singkat",
  "suggested_tadabbur_query": "2-3 kata kunci emosi untuk pencarian RAG"
}"""


def _is_local_ollama(url: str) -> bool:
    lowered = url.lower()
    return "localhost" in lowered or "127.0.0.1" in lowered


def _local_prototype_reflection(
    text: str,
    mood_hint: str | None = None,
    baseline_tier: JournalRiskLevel = "aman",
    display_name: str | None = None,
    preferred_focus: str | None = None,
) -> dict:
    """
    Fallback aman untuk prototipe ketika LLM API tidak aktif atau gagal.
    Menyesuaikan nada refleksi dengan baseline_tier serta preferensi pengguna.
    """
    lowered = text.lower()
    mood = (mood_hint or "").strip().lower()
    sapaan = f"{display_name}, " if display_name else ""

    if baseline_tier == "risiko_tinggi":
        return {
            "risk_level": "risiko_tinggi",
            "triage_reason": "Terdeteksi distres emosional berat pada evaluasi lokal; disarankan grounding ringan dan dukungan profesional.",
            "llm_used": False,
            "analysis_card": AnalysisCard(
                primary_emotion="Beban emosional berat dan kelelahan mendalam",
                thought_pattern="Pikiran terasa sangat sesak sehingga wajar jika sulit melihat jalan keluar sendirian saat ini.",
                islamic_reframing=f"{sapaan}Allah Maha Mengetahui betapa berat perjuangan hatimu. Prinsip Tawazun mengajakmu mencari pertolongan profesional atau orang tepercaya sebagai bagian dari ikhtiar yang mulia.",
                tafakkur_guide="Tidak perlu memaksa diri memikirkan semuanya sekarang. Letakkan tangan di dada, tarik napas perlahan 4 detik, hembuskan 6 detik, lalu pertimbangkan menghubungi konselor atau psikolog di bawah.",
            ),
            "suggested_tadabbur_query": "sabar tenang harapan",
        }

    if any(w in lowered for w in ["cemas", "khawatir", "overthinking", "gelisah", "takut"]) or mood == "cemas":
        emotion = "Cemas dan gelisah"
        pattern = "Pikiran cenderung melompat ke skenario terburuk di masa depan sehingga terasa berat sekarang."
        reframing = f"{sapaan}dalam prinsip tawakal, cukup fokus pada ikhtiar kecil yang berada dalam kendalimu hari ini, lalu serahkan hasilnya kepada Allah SWT."
        query = "cemas gelisah tenang"
        fallback_tier: JournalRiskLevel = "waspada" if baseline_tier == "aman" else baseline_tier
    elif any(w in lowered for w in ["lelah", "capek", "tugas", "kewalahan", "burnout", "penat"]) or mood in ("lelah", "kewalahan"):
        emotion = "Lelah dan kewalahan"
        pattern = "Merasa seluruh tanggung jawab harus selesai sempurna sekaligus tanpa memberi ruang jeda bagi diri sendiri."
        reframing = f"{sapaan}prinsip Tawazun mengingatkan bahwa menjaga kesehatan jiwa dan raga juga merupakan amanah; beristirahat sejenak adalah bagian dari ikhtiar."
        query = "lelah beban berat"
        fallback_tier = "waspada" if baseline_tier == "aman" else baseline_tier
    elif any(w in lowered for w in ["sedih", "kecewa", "sendiri", "sepi", "gagal"]) or mood == "sedih":
        emotion = "Sedih dan kecewa"
        pattern = "Menilai diri secara keras atas hal yang belum berjalan sesuai harapan."
        reframing = f"{sapaan}dengan husnudzon dan penerimaan terhadap ketetapan-Nya (qada dan qadar), kegagalan bukan berarti dirimu tidak berharga, melainkan bagian dari proses belajar."
        query = "sedih kecewa"
        fallback_tier = "waspada" if baseline_tier == "aman" else baseline_tier
    else:
        emotion = mood_hint.capitalize() if mood_hint else "Stabil dan reflektif"
        pattern = "Pikiran mampu mengamati keadaan hari ini secara cukup jernih dan seimbang."
        reframing = f"{sapaan}melalui muhasabah yang lembut (Qaulan Maisura), syukuri langkah-langkah kecil hari ini dan jaga ritme istirahat serta ibadah dengan tenang."
        query = "tenang syukur"
        fallback_tier = baseline_tier

    reason = (
        "Terdeteksi tanda stres/kelelahan sedang pada evaluasi lokal."
        if fallback_tier == "waspada"
        else "Terdeteksi sebagai refleksi harian ringan dalam kondisi relatif aman."
    )

    return {
        "risk_level": fallback_tier,
        "triage_reason": reason,
        "llm_used": False,
        "analysis_card": AnalysisCard(
            primary_emotion=emotion,
            thought_pattern=pattern,
            islamic_reframing=reframing,
            tafakkur_guide="Duduk nyaman, tarik napas perlahan 4 detik, tahan 4 detik, lalu hembuskan 6 detik sambil beristighfar secara tenang.",
        ),
        "suggested_tadabbur_query": query,
    }


async def _request_llm_json(
    url: str,
    model: str,
    user_prompt: str,
    api_key: str | None = None,
) -> dict | None:
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    payload = {
        "model": model,
        "temperature": 0.25,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
        raw_content = data["choices"][0]["message"]["content"]
        return json.loads(raw_content)
    except Exception:
        return None


async def analyze_journal_with_llm(
    text: str,
    mood_hint: str | None = None,
    baseline_tier: JournalRiskLevel = "aman",
    display_name: str | None = None,
    preferred_focus: str | None = None,
) -> dict:
    """
    Layer 3: Memanggil LLM API (berkunci, Ollama lokal, atau free keyless LLM)
    dengan rubrik 4 kategori risiko dan konteks personalisasi non-sensitif.
    """
    personal_ctx = f"Nama panggilan pengguna: {display_name}\n" if display_name else ""

    user_prompt = (
        f"{personal_ctx}"
        f"Mood awal pengguna: {mood_hint or 'tidak disebutkan'}\n"
        f"Indikasi awal sistem lokal: {baseline_tier}\n"
        f"Catatan jurnal:\n{text}"
    ).strip()

    parsed: dict | None = None
    has_key = bool(settings.llm_api_key.strip())
    if has_key or _is_local_ollama(settings.llm_api_url):
        parsed = await _request_llm_json(
            settings.llm_api_url,
            settings.llm_model,
            user_prompt,
            api_key=settings.llm_api_key.strip() or None,
        )

    if parsed is None and settings.enable_free_keyless_llm:
        parsed = await _request_llm_json(
            settings.free_keyless_llm_url,
            "openai",
            user_prompt,
            api_key=None,
        )

    if not isinstance(parsed, dict):
        return _local_prototype_reflection(
            text,
            mood_hint,
            baseline_tier,
            display_name=display_name,
            preferred_focus=preferred_focus,
        )

    raw_tier = str(parsed.get("risk_level", "")).strip().lower()
    llm_tier: JournalRiskLevel = (
        raw_tier if raw_tier in VALID_RISK_LEVELS else baseline_tier  # type: ignore[assignment]
    )

    return {
        "is_off_topic": bool(parsed.get("is_off_topic", False)),
        "risk_level": llm_tier,
        "triage_reason": parsed.get("triage_reason") or "Evaluasi klasifikasi kontekstual oleh LLM.",
        "llm_used": True,
        "analysis_card": AnalysisCard(
            primary_emotion=parsed.get("primary_emotion", "Refleksi diri"),
            thought_pattern=parsed.get("thought_pattern", "Pola pikir sedang dievaluasi."),
            islamic_reframing=parsed.get(
                "islamic_reframing",
                "Tetap jaga prasangka baik dan ikhtiar bertahap.",
            ),
            tafakkur_guide=parsed.get(
                "tafakkur_guide",
                "Tarik napas perlahan dan luangkan jeda tenang sejenak.",
            ),
        ),
        "suggested_tadabbur_query": parsed.get("suggested_tadabbur_query", "tenang"),
    }
