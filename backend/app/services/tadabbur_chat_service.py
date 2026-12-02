import httpx
from app.config import settings
from app.schemas import (
    ChatMessage,
    TadabburChatResponse,
    TadabburItem,
)
from app.services.rag_service import rag_service
from app.services.safety_guardrails import evaluate_safety_triage, load_help_directory

DISCLAIMER_CHAT = (
    "Saran reflektif ini disusun berdasarkan korpus Al-Qur'an & Hadis terkurasi "
    "(EQuran.id & hadith-api). Bukan diagnosis medis atau pengganti psikolog/ustadz."
)
DISCLAIMER_CRISIS = (
    "Sakinah-AI bukan layanan krisis medis. Segera hubungi konselor kampus, "
    "psikolog, Puskesmas, atau layanan darurat terdekat."
)

SYSTEM_PROMPT_TADABBUR_RAG = """Kamu adalah Sakinah-AI, asisten pendamping refleksi kesehatan mental Islami yang hangat, empatik, dan membumi untuk anak muda Indonesia (bergaya percakapan seperti ChatGPT, dengan prinsip Qaulan Maisura — lembut dan tidak menghakimi).

TUGAS UTAMA:
Dengarkan keluhan/pertanyaan pengguna, berikan saran reflektif yang menenangkan dan praktis, lalu hubungkan dengan ayat Al-Qur'an dan/atau hadis yang HANYA berasal dari KONTEKS RAG di bawah ini.

ATURAN WAJIB:
1. DILARANG mengarang atau mengutip ayat Al-Qur'an maupun hadis di luar KONTEKS RAG yang diberikan.
2. Sebutkan rujukan yang kamu gunakan secara jelas (contoh: "Dalam QS. Al-Insyirah: 5–6..." atau "Sebagaimana HR. Bukhari No. 5641...").
3. DILARANG mendiagnosis gangguan mental atau menyalahkan pengguna ("kurang iman", "kurang ibadah", dll.).
4. Gunakan bahasa Indonesia yang natural, hangat, singkat-padat (2–4 paragraf), mudah dibaca, dan diakhiri 1 pertanyaan lembut atau ajakan langkah kecil.
5. Jika kondisi terasa berat, ingatkan prinsip Tawazun bahwa berikhtiar ke konselor/psikolog juga sangat dianjurkan."""


def _format_rag_context(items: list[TadabburItem]) -> str:
    blocks = []
    for idx, item in enumerate(items, start=1):
        blocks.append(
            f"[Sumber {idx}] {item.title}\n"
            f"Referensi: {item.source_metadata.reference} ({item.source_metadata.authenticity})\n"
            f"Terjemahan: {item.translation_id}\n"
            f"Catatan Refleksi: {item.reflection_note}"
        )
    return "\n\n".join(blocks)


def _compose_rag_grounded_reply(user_text: str, items: list[TadabburItem]) -> str:
    """
    Penyusun respons percakapan berbasis RAG lokal ketika LLM eksternal tidak aktif
    atau tidak terjangkau. Menggabungkan empati terhadap topik user dengan rujukan hasil retrieval.
    """
    lowered = user_text.lower()
    if any(k in lowered for k in ["skripsi", "tugas", "kuliah", "kerja", "deadline", "kewalahan"]):
        opening = (
            "Wajar banget kalau kamu merasa kewalahan saat tanggung jawab dan tenggat waktu terasa menumpuk sekaligus. "
            "Di saat seperti ini, kamu tidak harus menyelesaikan semuanya dalam satu malam—mengakui bahwa dirimu butuh jeda adalah langkah yang sehat."
        )
    elif any(k in lowered for k in ["overthinking", "masa depan", "takut gagal", "cemas", "gelisah", "khawatir"]):
        opening = (
            "Pikiran yang terus berputar memikirkan masa depan dan kemungkinan buruk memang bisa menguras energi batin. "
            "Coba tarik napas sebentar dan kembalikan fokusmu ke hal kecil yang masih bisa kamu kendalikan hari ini."
        )
    elif any(k in lowered for k in ["sedih", "patah hati", "kecewa", "sendirian", "kesepian", "gagal"]):
        opening = (
            "Terima kasih sudah mau jujur tentang rasa sedih atau kecewa yang sedang kamu simpan. "
            "Perasaan itu valid, dan kamu tidak perlu buru-buru memaksa diri terlihat baik-baik saja."
        )
    elif any(k in lowered for k in ["marah", "kesal", "emosi", "konflik", "keluarga", "teman"]):
        opening = (
            "Saat hati sedang panas atau tersinggung oleh keadaan maupun ucapan orang lain, wajar kalau emosi terasa ingin segera diluapkan. "
            "Memberi jeda sejenak sebelum merespons sering kali menyelamatkan hati kita dari penyesalan."
        )
    else:
        opening = (
            "Terima kasih sudah berbagi cerita di sini. Apa pun yang sedang kamu hadapi saat ini, "
            "luangkan ruang yang lembut untuk mendengar dirimu sendiri tanpa menghakimi."
        )

    guidance_lines = []
    for item in items[:2]:
        guidance_lines.append(
            f"Sebagai pegangan hati, dalam **{item.title}** disebutkan: *\"{item.translation_id}\"* "
            f"{item.reflection_note}"
        )

    closing = (
        "Untuk langkah kecil sekarang, coba ambil 1–2 menit jeda tenang (atau berwudhu perlahan) dan pilih satu hal paling ringan yang bisa kamu lakukan hari ini. "
        "Kalau boleh cerita lebih lanjut, bagian mana dari situasi ini yang paling membebani pikiranmu?"
    )

    return "\n\n".join([opening, *guidance_lines, closing])


def _is_local_ollama(url: str) -> bool:
    lowered = url.lower()
    return "localhost" in lowered or "127.0.0.1" in lowered


async def _post_openai_compatible(
    url: str,
    model: str,
    api_messages: list[dict[str, str]],
    api_key: str | None = None,
) -> str | None:
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    payload = {
        "model": model,
        "temperature": 0.5,
        "messages": api_messages,
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
        content = data["choices"][0]["message"]["content"].strip()
        return content or None
    except Exception:
        return None


async def _call_llm_with_rag(
    messages: list[ChatMessage],
    retrieved_items: list[TadabburItem],
) -> tuple[str | None, str]:
    rag_context = _format_rag_context(retrieved_items)
    system_content = f"{SYSTEM_PROMPT_TADABBUR_RAG}\n\n=== KONTEKS RAG TERVERIFIKASI ===\n{rag_context}"

    api_messages = [{"role": "system", "content": system_content}]
    for msg in messages[-8:]:
        api_messages.append({"role": msg.role, "content": msg.content})

    # 1. Prioritas utama: API key yang dikonfigurasi (Groq / Gemini / OpenRouter) atau Ollama lokal
    has_key = bool(settings.llm_api_key.strip())
    if has_key or _is_local_ollama(settings.llm_api_url):
        reply = await _post_openai_compatible(
            settings.llm_api_url,
            settings.llm_model,
            api_messages,
            api_key=settings.llm_api_key.strip() or None,
        )
        if reply:
            return reply, "llm_api"

    # 2. Free keyless LLM API (Pollinations OpenAI-compatible) jika diaktifkan
    if settings.enable_free_keyless_llm:
        reply = await _post_openai_compatible(
            settings.free_keyless_llm_url,
            "openai",
            api_messages,
            api_key=None,
        )
        if reply:
            return reply, "free_llm_api"

    return None, "rag_composer_lokal"


async def generate_tadabbur_chat_reply(
    messages: list[ChatMessage],
    top_k: int = 3,
) -> TadabburChatResponse:
    latest_user_msg = next(
        (m.content for m in reversed(messages) if m.role == "user"),
        messages[-1].content,
    )

    is_crisis, _reason = evaluate_safety_triage(latest_user_msg)
    if is_crisis:
        return TadabburChatResponse(
            risk_level="krisis",
            stop_self_reflection=True,
            reply=(
                "Terima kasih sudah berani menceritakan apa yang sedang kamu rasakan. "
                "Kondisi seberat ini terlalu berharga untuk ditanggung sendirian, dan kamu berhak mendapatkan pendampingan langsung dari manusia maupun tenaga profesional. "
                "Untuk keselamatanmu, sesi refleksi mandiri dihentikan sementara—silakan hubungi salah satu layanan bantuan di bawah ini."
            ),
            generation_mode="safety_guardrail",
            sources=[],
            help_resources=load_help_directory(),
            disclaimer=DISCLAIMER_CRISIS,
        )

    retrieved = rag_service.search(latest_user_msg, top_k=top_k)
    llm_reply, mode = await _call_llm_with_rag(messages, retrieved)
    if llm_reply:
        return TadabburChatResponse(
            risk_level="ringan",
            stop_self_reflection=False,
            reply=llm_reply,
            generation_mode=mode,  # type: ignore[arg-type]
            sources=retrieved,
            help_resources=[],
            disclaimer=DISCLAIMER_CHAT,
        )

    fallback_reply = _compose_rag_grounded_reply(latest_user_msg, retrieved)
    return TadabburChatResponse(
        risk_level="ringan",
        stop_self_reflection=False,
        reply=fallback_reply,
        generation_mode="rag_composer_lokal",
        sources=retrieved,
        help_resources=[],
        disclaimer=DISCLAIMER_CHAT,
    )
