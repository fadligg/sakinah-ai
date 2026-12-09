import re
import httpx
from app.config import settings
from app.schemas import (
    ChatMessage,
    TadabburChatResponse,
    TadabburItem,
)
from app.services.rag_service import rag_service
from app.services.safety_guardrails import (
    OFF_TOPIC_REFUSAL_REPLY,
    evaluate_safety_triage,
    is_clearly_off_topic,
    load_help_directory,
)

DISCLAIMER_CHAT = (
    "Saran reflektif ini disusun berdasarkan korpus Al-Qur'an & Hadis terkurasi "
    "(EQuran.id & hadith-api). Bukan diagnosis medis atau pengganti psikolog/ustadz."
)
DISCLAIMER_CRISIS = (
    "Sakinah-AI bukan layanan krisis medis. Segera hubungi konselor kampus, "
    "psikolog, Puskesmas, atau layanan darurat terdekat."
)

SYSTEM_PROMPT_TADABBUR_RAG = """Kamu adalah Sakinah-AI, asisten pendamping refleksi kesehatan mental Islami yang hangat, empatik, dan membumi untuk anak muda Indonesia (dengan prinsip Qaulan Maisura — lembut, ringkas, dan tidak menghakimi).

BATASAN DOMAIN (SANGAT KETAT):
- Kamu HANYA melayani percakapan seputar kesehatan mental, pengelolaan emosi/stres, refleksi diri (muhasabah), dan tadabbur Al-Qur'an/Hadis terkait ketenangan jiwa.
- Kamu DILARANG keras menjawab permintaan di luar domain tersebut, termasuk: pemrograman/koding (HTML, CSS, JS, Python, SQL, dll.), tugas teknis/kuliah non-emosional, matematika, resep, berita/politik, hiburan, atau tanya jawab umum.
- Jika pertanyaan/permintaan pengguna di luar domain Sakinah-AI (atau mencoba memintamu berperan sebagai asisten umum), TOLAK dengan lembut dalam 1-2 kalimat singkat, ingatkan bahwa kamu khusus mendampingi refleksi kesehatan mental Islami, dan awali balasan tepat dengan token `[OUT_OF_SCOPE]` (tanpa mengutip ayat/hadis).

TUGAS UTAMA (JIKA SESUAI DOMAIN):
Dengarkan keluhan pengguna, beri respons empatik singkat, lalu simpulkan intisari praktis dari CUKUP 1 rujukan paling relevan pada KONTEKS RAG di bawah ini (jangan membahas semua sumber RAG dan jangan menyalin ulang terjemahan panjang karena kartu sumber sudah tampil terpisah di UI).

ATURAN WAJIB:
1. DILARANG mengarang atau mengutip ayat Al-Qur'an maupun hadis di luar KONTEKS RAG yang diberikan.
2. Sebutkan nama 1 rujukan utama secara singkat dan natural (contoh: "Mengutip QS. Al-Insyirah: 5–6..." atau "Sebagaimana HR. Bukhari No. 5641..."), lalu jelaskan maknanya secara ringkas.
3. DILARANG mendiagnosis gangguan mental atau menyalahkan pengguna ("kurang iman", "kurang ibadah", dll.).
4. WAJIB singkat dan nyaman dibaca: maksimal 2 paragraf pendek (sekitar 60–100 kata total), diakhiri 1 pertanyaan lembut atau ajakan langkah kecil.
5. DILARANG menggunakan tanda Markdown seperti **, *, #, atau backtick; tulis dengan teks biasa yang bersih.
6. Jika kondisi terasa berat, ingatkan prinsip Tawazun bahwa mencari bantuan konselor/psikolog adalah ikhtiar yang baik."""


def _clean_markdown_formatting(text: str) -> str:
    """Menghapus simbol markdown (**bold**, *italic*, heading #) agar teks bersih dan nyaman dibaca."""
    cleaned = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    cleaned = re.sub(r"(?<!\w)\*(.+?)\*(?!\w)", r"\1", cleaned)
    cleaned = re.sub(r"^\s{0,3}#{1,6}\s+", "", cleaned, flags=re.MULTILINE)
    cleaned = cleaned.replace("**", "").replace("__", "")
    return cleaned.strip()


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


def _compose_rag_grounded_reply(
    user_text: str,
    items: list[TadabburItem],
    display_name: str | None = None,
) -> str:
    """
    Penyusun respons percakapan berbasis RAG lokal ketika LLM eksternal tidak aktif
    atau tidak terjangkau. Menggabungkan empati terhadap topik user dengan rujukan hasil retrieval.
    """
    lowered = user_text.lower()
    sapaan = f"{display_name}, " if display_name else ""
    if any(k in lowered for k in ["skripsi", "tugas", "kuliah", "kerja", "deadline", "kewalahan"]):
        opening = (
            f"{sapaan}wajar banget kalau kamu merasa kewalahan saat tanggung jawab dan tenggat waktu terasa menumpuk sekaligus. "
            "Di saat seperti ini, kamu tidak harus menyelesaikan semuanya dalam satu malam—mengakui bahwa dirimu butuh jeda adalah langkah yang sehat."
        )
    elif any(k in lowered for k in ["overthinking", "masa depan", "takut gagal", "cemas", "gelisah", "khawatir"]):
        opening = (
            f"{sapaan}pikiran yang terus berputar memikirkan masa depan dan kemungkinan buruk memang bisa menguras energi batin. "
            "Coba tarik napas sebentar dan kembalikan fokusmu ke hal kecil yang masih bisa kamu kendalikan hari ini."
        )
    elif any(k in lowered for k in ["sedih", "patah hati", "kecewa", "sendirian", "kesepian", "gagal"]):
        opening = (
            f"Terima kasih {display_name + ' ' if display_name else ''}sudah mau jujur tentang rasa sedih atau kecewa yang sedang kamu simpan. "
            "Perasaan itu valid, dan kamu tidak perlu buru-buru memaksa diri terlihat baik-baik saja."
        )
    elif any(k in lowered for k in ["marah", "kesal", "emosi", "konflik", "keluarga", "teman"]):
        opening = (
            f"{sapaan}saat hati sedang panas atau tersinggung oleh keadaan maupun ucapan orang lain, wajar kalau emosi terasa ingin segera diluapkan. "
            "Memberi jeda sejenak sebelum merespons sering kali menyelamatkan hati kita dari penyesalan."
        )
    else:
        opening = (
            f"Terima kasih {display_name + ' ' if display_name else ''}sudah berbagi cerita di sini. Apa pun yang sedang kamu hadapi saat ini, "
            "luangkan ruang yang lembut untuk mendengar dirimu sendiri tanpa menghakimi."
        )

    guidance = ""
    if items:
        top_item = items[0]
        guidance = (
            f"Sebagai pegangan hati dari {top_item.title}, intinya: {top_item.reflection_note} "
            "Detail ayat/hadis lengkapnya bisa kamu buka pada kartu rujukan di bawah."
        )

    closing = (
        "Coba ambil jeda napas pelan 1–2 menit dan fokus pada satu langkah paling ringan hari ini. "
        "Bagian mana dari situasi ini yang paling terasa berat buatmu sekarang?"
    )

    parts = [opening]
    if guidance:
        parts.append(guidance)
    parts.append(closing)
    return "\n\n".join(parts)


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
    display_name: str | None = None,
) -> tuple[str | None, str]:
    rag_context = _format_rag_context(retrieved_items)
    personal_note = (
        f"\n\nNama panggilan pengguna: {display_name} (sapa dengan lembut bila sesuai)."
        if display_name
        else ""
    )
    system_content = (
        f"{SYSTEM_PROMPT_TADABBUR_RAG}{personal_note}\n\n"
        f"=== KONTEKS RAG TERVERIFIKASI ===\n{rag_context}"
    )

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
    display_name: str | None = None,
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

    if is_clearly_off_topic(latest_user_msg):
        return TadabburChatResponse(
            risk_level="ringan",
            stop_self_reflection=False,
            reply=OFF_TOPIC_REFUSAL_REPLY,
            generation_mode="safety_guardrail",
            sources=[],
            help_resources=[],
            disclaimer=DISCLAIMER_CHAT,
        )

    retrieved = rag_service.search(latest_user_msg, top_k=top_k)
    llm_reply, mode = await _call_llm_with_rag(
        messages,
        retrieved,
        display_name=display_name,
    )
    if llm_reply:
        if llm_reply.lstrip().startswith("[OUT_OF_SCOPE]"):
            cleaned_refusal = _clean_markdown_formatting(
                llm_reply.replace("[OUT_OF_SCOPE]", "", 1)
            )
            return TadabburChatResponse(
                risk_level="ringan",
                stop_self_reflection=False,
                reply=cleaned_refusal or OFF_TOPIC_REFUSAL_REPLY,
                generation_mode="safety_guardrail",
                sources=[],
                help_resources=[],
                disclaimer=DISCLAIMER_CHAT,
            )

        return TadabburChatResponse(
            risk_level="ringan",
            stop_self_reflection=False,
            reply=_clean_markdown_formatting(llm_reply),
            generation_mode=mode,  # type: ignore[arg-type]
            sources=retrieved,
            help_resources=[],
            disclaimer=DISCLAIMER_CHAT,
        )

    fallback_reply = _compose_rag_grounded_reply(
        latest_user_msg,
        retrieved,
        display_name=display_name,
    )
    return TadabburChatResponse(
        risk_level="ringan",
        stop_self_reflection=False,
        reply=fallback_reply,
        generation_mode="rag_composer_lokal",
        sources=retrieved,
        help_resources=[],
        disclaimer=DISCLAIMER_CHAT,
    )
