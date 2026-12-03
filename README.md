
<div align="center">

  # Sakinah-AI: Islamic Mental Wellness Assistant

  <p>
    <img src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?logo=tailwind-css&logoColor=white" />
    <img src="https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white" />
    <img src="https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white" />
  </p>

  <p>
    <img src="https://img.shields.io/badge/AI-RAG%20Powered-purple" />
    <img src="https://img.shields.io/badge/Project-Academic%20Prototype-orange" />
    <img src="https://img.shields.io/badge/Status-In%20Development-yellow" />
  </p>

</div>

---

Prototipe aplikasi web edukasi kesehatan mental dengan nilai Islam dan AI pendamping refleksi.

## Struktur Proyek

- `backend/`: Python FastAPI (Triage & Safety Guardrails, AI Reframing, RAG Tadabbur dari korpus terkurasi, serta API Konten Edukasi & Direktori Bantuan).
- `frontend/`: Next.js (App Router) + TypeScript + Tailwind CSS (Beranda, Edukasi, Jurnal Muhasabah, Tadabbur, Sakinah Tracker, Direktori Bantuan).

## Cara Menjalankan Lokal

### 1. Backend (FastAPI)

```powershell
cd backend
.\.venv\Scripts\activate
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

*Catatan:* Jika `LLM_API_KEY` pada `.env` masih kosong, backend otomatis berjalan dalam **mode prototipe lokal yang aman** tanpa memanggil API eksternal.

Untuk menyinkronkan ulang korpus RAG dari API open-source (EQuran.id API v2 & `fawazahmed0/hadith-api`):

```powershell
python scripts\sync_corpus.py
```

Atau melalui endpoint `POST /api/v1/tadabbur/sync`.

Untuk menjalankan pengujian backend:

```powershell
pytest
```

### 2. Frontend (Next.js)

```powershell
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

