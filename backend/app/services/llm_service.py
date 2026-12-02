import json
import httpx
from app.config import settings
from app.schemas import AnalysisCard

SYSTEM_PROMPT = """Kamu adalah Sakinah-AI, pendamping edukasi dan refleksi kesehatan mental berbasis nilai Islam (Tazkiyatun Nafs, Qaulan Maisura, Tawazun).
ATURAN WAJIB:
1. Kamu BUKAN psikolog, psikiater, atau layanan krisis. DILARANG mendiagnosis gangguan mental atau memberi label klinis.
2. DILARANG menyalahkan pengguna atau menyamakan masalah kesehatan mental dengan kurangnya iman.
3. Gunakan bahasa Indonesia yang empatik, lembut, menenangkan, dan tidak menghakimi (Qaulan Maisura).
4. JANGAN mengarang teks Arab ayat atau hadis.
5. Jika teks menunjukkan indikasi gejala klinis berat, keputusasaan ekstrem, atau risiko menyakiti diri, set "risk_level" = "krisis". Jika stres harian/burnout ringan, set "risk_level" = "ringan".
6. Keluarkan HANYA JSON valid dengan struktur:
{
  "risk_level": "ringan" | "krisis",
  "triage_reason": "penjelasan singkat alasan klasifikasi",
  "primary_emotion": "emosi utama",
  "thought_pattern": "kemungkinan pola pikir non-klinis",
  "islamic_reframing": "reframing Islami (husnudzon/tawakal/qada & qadar)",
  "tafakkur_guide": "panduan pernapasan sadar atau langkah tenang singkat",
  "suggested_tadabbur_query": "2-3 kata kunci emosi untuk pencarian RAG"
}"""


def _local_prototype_reflection(text: str, mood_hint: str | None = None) -> dict:
    """
    Fallback aman untuk prototipe ketika LLM_API_KEY belum diisi atau API gagal.
    Tidak mengarang ayat/hadis dan tidak mendiagnosis.
    """
    lowered = text.lower()
    mood = (mood_hint or "").strip().lower()

    if any(w in lowered for w in ["cemas", "khawatir", "overthinking", "gelisah", "takut"]) or mood == "cemas":
        emotion = "Cemas dan gelisah"
        pattern = "Pikiran cenderung melompat ke skenario terburuk di masa depan sehingga terasa berat sekarang."
        reframing = "Dalam prinsip tawakal, cukup fokus pada ikhtiar kecil yang berada dalam kendalimu hari ini, lalu serahkan hasilnya kepada Allah SWT."
        query = "cemas gelisah tenang"
    elif any(w in lowered for w in ["lelah", "capek", "tugas", "kewalahan", "burnout", "penat"]) or mood == "lelah":
        emotion = "Lelah dan kewalahan"
        pattern = "Merasa seluruh tanggung jawab harus selesai sempurna sekaligus tanpa memberi ruang jeda bagi diri sendiri."
        reframing = "Prinsip Tawazun mengingatkan bahwa menjaga kesehatan jiwa dan raga juga merupakan amanah; beristirahat sejenak adalah bagian dari ikhtiar."
        query = "lelah beban berat"
    elif any(w in lowered for w in ["sedih", "kecewa", "sendiri", "sepi", "gagal"]) or mood == "sedih":
        emotion = "Sedih dan kecewa"
        pattern = "Menilai diri secara keras atas hal yang belum berjalan sesuai harapan."
        reframing = "Dengan husnudzon dan penerimaan terhadap ketetapan-Nya (qada dan qadar), kegagalan bukan berarti dirimu tidak berharga, melainkan bagian dari proses belajar."
        query = "sedih kecewa"
    else:
        emotion = mood_hint.capitalize() if mood_hint else "Sedang memproses perasaan"
        pattern = "Pikiran sedang berusaha mengurai berbagai peristiwa dan emosi yang datang bersamaan."
        reframing = "Melalui muhasabah yang lembut (Qaulan Maisura), hargai dirimu yang mau meluangkan waktu untuk jujur pada perasaan sendiri."
        query = "tenang syukur"

    return {
        "risk_level": "ringan",
        "triage_reason": "Terdeteksi sebagai refleksi/stres harian ringan pada mode prototipe lokal.",
        "analysis_card": AnalysisCard(
            primary_emotion=emotion,
            thought_pattern=pattern,
            islamic_reframing=reframing,
            tafakkur_guide="Duduk nyaman, tarik napas perlahan 4 detik, tahan 4 detik, lalu hembuskan 6 detik sambil beristighfar secara tenang.",
        ),
        "suggested_tadabbur_query": query,
    }


async def analyze_journal_with_llm(text: str, mood_hint: str | None = None) -> dict:
    """
    Memanggil LLM API jika tersedia; jika tidak tersedia atau gagal,
    otomatis kembali ke respons prototipe aman (safe fallback).
    """
    if not settings.llm_api_key.strip():
        return _local_prototype_reflection(text, mood_hint)

    user_prompt = f"Mood awal pengguna: {mood_hint or 'tidak disebutkan'}\nCatatan jurnal:\n{text}"
    payload = {
        "model": settings.llm_model,
        "temperature": 0.3,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
    }
    headers = {
        "Authorization": f"Bearer {settings.llm_api_key}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(settings.llm_api_url, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()

        raw_content = data["choices"][0]["message"]["content"]
        parsed = json.loads(raw_content)

        risk_level = "krisis" if parsed.get("risk_level") == "krisis" else "ringan"
        return {
            "risk_level": risk_level,
            "triage_reason": parsed.get("triage_reason", "Evaluasi klasifikasi awal oleh LLM."),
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
    except Exception:
        # Safe fallback: tidak pernah menampilkan hal berbahaya atau mengarang sumber
        return _local_prototype_reflection(text, mood_hint)
