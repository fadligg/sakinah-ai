# Sakinah-AI: Islamic Mental Wellness Assistant

Prototipe aplikasi web edukasi kesehatan mental dengan nilai Islam dan AI pendamping refleksi (Project Akhir ICT dan Islam — Teknik Informatika UIN Sunan Gunung Djati Bandung).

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

## Catatan Kurasi & Verifikasi Sebelum Rilis
- Pastikan tim kurasi konten memeriksa redaksi Arab, nomor hadis, dan rincian bibliografi di `backend/app/data/corpus.json`.
- Pastikan kontak layanan konselor kampus UIN SGD dan Puskesmas pada `backend/app/data/help_directory.json` serta `frontend/src/data/staticContent.ts` diisi dan diverifikasi sebelum gelar karya/rilis.
