-- Skema PostgreSQL untuk Supabase (Sakinah-AI)
-- Jalankan di Supabase SQL Editor (opsional, atau otomatis dibuat/disesuaikan oleh init_db()).

CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- Jika tabel users sudah terlanjur dibuat sebelumnya, hapus kolom preferred_focus:
ALTER TABLE public.users DROP COLUMN IF EXISTS preferred_focus;

CREATE TABLE IF NOT EXISTS public.journal_entries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    mood_hint TEXT NOT NULL,
    text TEXT NOT NULL,
    risk_level TEXT NOT NULL,
    risk_score INTEGER NOT NULL,
    response_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_journal_user_created
    ON public.journal_entries (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.tadabbur_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    generation_mode TEXT,
    source_ids_json TEXT NOT NULL DEFAULT '[]',
    stop_self_reflection INTEGER NOT NULL DEFAULT 0,
    disclaimer TEXT
);

CREATE INDEX IF NOT EXISTS idx_tadabbur_user_created
    ON public.tadabbur_messages (user_id, created_at DESC);

-- Aktifkan Row Level Security agar tabel tidak terbuka lewat Supabase PostgREST/anon key publik.
-- Backend FastAPI terhubung via connection string Postgres (role postgres) sehingga tetap dapat membaca/menulis.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tadabbur_messages ENABLE ROW LEVEL SECURITY;
