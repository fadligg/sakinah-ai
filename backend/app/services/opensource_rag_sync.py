import json
from pathlib import Path
import httpx
from app.services.rag_service import rag_service

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
EQURAN_BASE = "https://equran.id/api/v2/surat"
HADITH_CDN_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions"

QURAN_MANIFEST = [
    {
        "id": "qs-al-insyirah-5-6",
        "surah": 94,
        "ayahs": [5, 6],
        "title": "QS. Al-Insyirah: 5–6",
        "emotion_tags": ["cemas", "kewalahan", "lelah", "stres", "beban", "kuliah", "skripsi", "tugas", "sedih"],
        "reflection_note": "Kesulitan tidak pernah berdiri sendirian; Allah menyertakan jalan keluar dan kelapangan bersama ujian tersebut.",
    },
    {
        "id": "qs-ar-rad-28",
        "surah": 13,
        "ayahs": [28],
        "title": "QS. Ar-Ra'd: 28",
        "emotion_tags": ["gelisah", "cemas", "takut", "overthinking", "tenang", "dzikir", "pikiran"],
        "reflection_note": "Mengingat Allah (dzikir) menjadi jangkar ketenangan batin ketika pikiran terasa ramai dan tidak menentu.",
    },
    {
        "id": "qs-ad-duha-3",
        "surah": 93,
        "ayahs": [3],
        "title": "QS. Ad-Duha: 3",
        "emotion_tags": ["sedih", "kesepian", "kecewa", "merasa gagal", "putus asa", "ditinggalkan", "patah hati"],
        "reflection_note": "Saat diri merasa sendirian atau tidak berharga, ayat ini meneguhkan bahwa rahmat Allah tidak pernah memutus harapan hamba-Nya.",
    },
    {
        "id": "qs-al-isra-28",
        "surah": 17,
        "ayahs": [28],
        "title": "QS. Al-Isra: 28 (Prinsip Qaulan Maisura)",
        "emotion_tags": ["marah", "tersinggung", "komunikasi", "lembut", "keluarga", "teman", "konflik"],
        "reflection_note": "Dasar pendekatan Qaulan Maisura: berbicara dengan lemah lembut dan penuh empati, termasuk kepada diri sendiri saat sedang berproses.",
    },
    {
        "id": "qs-al-baqarah-286",
        "surah": 2,
        "ayahs": [286],
        "title": "QS. Al-Baqarah: 286",
        "emotion_tags": ["beban", "berat", "lelah", "kewalahan", "kuliah", "skripsi", "stres", "tidak sanggup"],
        "reflection_note": "Pengingat bahwa Allah mengukur beban sesuai kesanggupan hamba-Nya dan selalu membuka pintu doa memohon kelapangan.",
    },
    {
        "id": "qs-az-zumar-53",
        "surah": 39,
        "ayahs": [53],
        "title": "QS. Az-Zumar: 53",
        "emotion_tags": ["putus asa", "menyesal", "bersalah", "dosa", "sedih", "kecewa", "harapan"],
        "reflection_note": "Menumbuhkan husnudzon bahwa rahmat Allah jauh lebih luas daripada rasa bersalah dan kekeliruan masa lalu.",
    },
    {
        "id": "qs-at-talaq-3",
        "surah": 65,
        "ayahs": [3],
        "title": "QS. At-Talaq: 3 (Prinsip Tawakal)",
        "emotion_tags": ["cemas", "khawatir", "masa depan", "tawakal", "rezeki", "karir", "lulus", "overthinking"],
        "reflection_note": "Meneguhkan prinsip tawakal: berikhtiar sebaik mungkin lalu mempercayakan kecukupan dan hasil akhirnya kepada Allah.",
    },
    {
        "id": "qs-al-baqarah-153",
        "surah": 2,
        "ayahs": [153],
        "title": "QS. Al-Baqarah: 153",
        "emotion_tags": ["sabar", "sholat", "ujian", "lelah", "stres", "kuat", "pertolongan"],
        "reflection_note": "Sabar dan sholat menjadi ruang jeda spiritual untuk memulihkan ketenangan hati di tengah tekanan hidup.",
    },
    {
        "id": "qs-ali-imran-139",
        "surah": 3,
        "ayahs": [139],
        "title": "QS. Ali 'Imran: 139",
        "emotion_tags": ["lemah", "sedih", "rendah diri", "insecure", "gagal", "kecewa", "semangat"],
        "reflection_note": "Dorongan agar tidak larut dalam rasa rendah diri atau kesedihan berkepanjangan, sambil tetap menjaga harapan dan keimanan.",
    },
    {
        "id": "qs-yusuf-87",
        "surah": 12,
        "ayahs": [87],
        "title": "QS. Yusuf: 87",
        "emotion_tags": ["putus asa", "harapan", "sedih", "menunggu", "doa", "lelah"],
        "reflection_note": "Mengajarkan untuk terus bergerak mencari jalan keluar dengan penuh harap dan tidak berputus asa dari rahmat Allah.",
    },
    {
        "id": "qs-ibrahim-7",
        "surah": 14,
        "ayahs": [7],
        "title": "QS. Ibrahim: 7",
        "emotion_tags": ["syukur", "nikmat", "tenang", "bahagia", "cukup", "membandingkan diri"],
        "reflection_note": "Menyadari nikmat-nikmat kecil yang sering terlupa membantu meredakan rasa kurang saat membandingkan diri dengan orang lain.",
    },
    {
        "id": "qs-al-fath-4",
        "surah": 48,
        "ayahs": [4],
        "title": "QS. Al-Fath: 4 (As-Sakinah)",
        "emotion_tags": ["sakinah", "ketenangan", "cemas", "panik", "gelisah", "hati", "tidur"],
        "reflection_note": "Allah-lah sumber ketenangan (as-sakinah) yang diturunkan ke dalam hati ketika situasi terasa menggentarkan.",
    },
]

HADITH_MANIFEST = [
    {
        "id": "hadith-tirmidzi-2038",
        "type": "hadith",
        "ind_edition": "ind-tirmidhi",
        "ara_edition": "ara-tirmidhi",
        "number": 2038,
        "title": "HR. Tirmidzi No. 2038 — Anjuran Berobat & Ikhtiar Medis",
        "reference": "Jami' at-Tirmidhi, Hadis No. 2038",
        "authenticity": "Hasan Sahih (at-Tirmidzi) / Sahih (Al-Albani & Syakir)",
        "emotion_tags": ["sakit", "ikhtiar", "medis", "psikolog", "bantuan", "cemas", "stigma", "terapi"],
        "reflection_note": "Menegaskan prinsip Tawazun: mencari pertolongan medis atau psikolog adalah bagian dari ikhtiar yang dianjurkan syariat, berjalan beriringan dengan doa.",
    },
    {
        "id": "hadith-bukhari-6369",
        "type": "dua",
        "ind_edition": "ind-bukhari",
        "ara_edition": "ara-bukhari",
        "number": 6369,
        "title": "HR. Bukhari No. 6369 — Doa Perlindungan dari Gelisah & Sedih",
        "reference": "Sahih al-Bukhari, Hadis No. 6369",
        "authenticity": "Sahih (Sahih al-Bukhari)",
        "emotion_tags": ["sedih", "gelisah", "cemas", "doa", "lelah", "lemah", "tidur", "overthinking"],
        "reflection_note": "Doa ma'tsur Nabi SAW untuk memohon perlindungan dari al-hamm (kekhawatiran masa depan) dan al-hazan (kesedihan atas masa lalu).",
    },
    {
        "id": "hadith-bukhari-5641",
        "type": "hadith",
        "ind_edition": "ind-bukhari",
        "ara_edition": "ara-bukhari",
        "number": 5641,
        "title": "HR. Bukhari No. 5641 — Penghapus Dosa di Balik Lelah & Sedih",
        "reference": "Sahih al-Bukhari, Hadis No. 5641",
        "authenticity": "Sahih (Sahih al-Bukhari)",
        "emotion_tags": ["lelah", "letih", "sedih", "khawatir", "susah", "ujian", "burnout", "stres"],
        "reflection_note": "Setiap kelelahan, kekhawatiran, dan kesedihan yang dirasakan tidak pernah sia-sia di sisi Allah; semuanya bernilai penggugur dosa bila disikapi dengan sabar.",
    },
    {
        "id": "hadith-bukhari-6116",
        "type": "hadith",
        "ind_edition": "ind-bukhari",
        "ara_edition": "ara-bukhari",
        "number": 6116,
        "title": "HR. Bukhari No. 6116 — Wasiat Menahan Amarah",
        "reference": "Sahih al-Bukhari, Hadis No. 6116",
        "authenticity": "Sahih (Sahih al-Bukhari)",
        "emotion_tags": ["marah", "emosi", "kesal", "kecewa", "konflik", "keluarga", "teman"],
        "reflection_note": "Nasihat ringkas namun mendalam untuk memberi jeda sebelum bereaksi ketika amarah atau kekesalan sedang memuncak.",
    },
]


def _fetch_quran_entry(client: httpx.Client, spec: dict) -> dict:
    url = f"{EQURAN_BASE}/{spec['surah']}"
    resp = client.get(url)
    resp.raise_for_status()
    data = resp.json()["data"]

    selected = [a for a in data["ayat"] if a["nomorAyat"] in spec["ayahs"]]
    arabic_text = " ۝ ".join(a["teksArab"].strip() for a in selected)
    translation_id = " ".join(a["teksIndonesia"].strip() for a in selected)

    return {
        "id": spec["id"],
        "type": "quran",
        "title": spec["title"],
        "arabic_text": arabic_text,
        "translation_id": translation_id,
        "emotion_tags": spec["emotion_tags"],
        "reflection_note": spec["reflection_note"],
        "source_metadata": {
            "reference": f"Al-Qur'an Surah {data['namaLatin']} [{spec['surah']}]: {', '.join(map(str, spec['ayahs']))}",
            "authenticity": "Al-Qur'an (Terjemahan Kemenag RI via EQuran.id API v2)",
            "verification_status": "terverifikasi_api_opensource",
            "verified_by": "Sinkronisasi Otomatis EQuran.id API v2",
            "api_source": url,
        },
    }


def _fetch_hadith_entry(
    client: httpx.Client,
    spec: dict,
    edition_cache: dict[str, dict[int, str]],
) -> dict:
    for edition in (spec["ind_edition"], spec["ara_edition"]):
        if edition not in edition_cache:
            ed_url = f"{HADITH_CDN_BASE}/{edition}.min.json"
            resp = client.get(ed_url)
            resp.raise_for_status()
            edition_cache[edition] = {
                int(h["hadithnumber"]): h["text"].strip()
                for h in resp.json().get("hadiths", [])
            }

    ind_url = f"{HADITH_CDN_BASE}/{spec['ind_edition']}/{spec['number']}.json"
    ind_text = edition_cache[spec["ind_edition"]][spec["number"]]
    ara_text = edition_cache[spec["ara_edition"]][spec["number"]]

    return {
        "id": spec["id"],
        "type": spec["type"],
        "title": spec["title"],
        "arabic_text": ara_text,
        "translation_id": ind_text,
        "emotion_tags": spec["emotion_tags"],
        "reflection_note": spec["reflection_note"],
        "source_metadata": {
            "reference": spec["reference"],
            "authenticity": spec["authenticity"],
            "verification_status": "terverifikasi_api_opensource",
            "verified_by": "Sinkronisasi Otomatis fawazahmed0/hadith-api",
            "api_source": ind_url,
        },
    }


def sync_corpus_from_opensource_apis() -> dict:
    """
    Mengambil data terverifikasi dari EQuran.id API v2 dan fawazahmed0/hadith-api,
    lalu menyimpannya ke backend/app/data/corpus.json untuk RAG lokal yang cepat.
    """
    corpus: list[dict] = []
    edition_cache: dict[str, dict[int, str]] = {}
    headers = {"User-Agent": "Sakinah-AI-Prototype/1.0"}
    with httpx.Client(timeout=30.0, headers=headers) as client:
        for q_spec in QURAN_MANIFEST:
            corpus.append(_fetch_quran_entry(client, q_spec))
        for h_spec in HADITH_MANIFEST:
            corpus.append(_fetch_hadith_entry(client, h_spec, edition_cache))

    corpus_path = DATA_DIR / "corpus.json"
    with open(corpus_path, "w", encoding="utf-8") as f:
        json.dump(corpus, f, ensure_ascii=False, indent=2)

    rag_service.reload()
    return {
        "status": "synced",
        "total_items": len(corpus),
        "sources_used": [
            "EQuran.id API v2 (https://equran.id/api/v2)",
            "fawazahmed0/hadith-api (https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1)",
        ],
    }
