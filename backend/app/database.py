import sqlite3
from pathlib import Path
from typing import Any, Sequence
from app.config import settings

DATA_DIR = Path(__file__).resolve().parent / "data"
DEFAULT_DB_PATH = DATA_DIR / "sakinah_users.db"
_PG_INITIALIZED = False


class DbIntegrityError(Exception):
    """Error integritas unik/foreign-key yang seragam untuk SQLite maupun PostgreSQL."""


def is_postgres_configured() -> bool:
    url = settings.database_url.strip().lower()
    return url.startswith("postgres://") or url.startswith("postgresql://")


def get_db_path() -> Path:
    if settings.db_path.strip():
        return Path(settings.db_path.strip())
    return DEFAULT_DB_PATH


def adapt_sql(sql: str, postgres: bool) -> str:
    """Mengubah placeholder '?' (SQLite) menjadi '%s' saat memakai PostgreSQL."""
    return sql.replace("?", "%s") if postgres else sql


class DatabaseSession:
    """Wrapper sinkron seragam untuk SQLite lokal dan PostgreSQL (Supabase)."""

    def __init__(self) -> None:
        self.postgres = is_postgres_configured()
        self._conn: Any = None
        self._integrity_exc: type[Exception] = sqlite3.IntegrityError

    def __enter__(self) -> "DatabaseSession":
        if self.postgres:
            import psycopg
            from psycopg.rows import dict_row

            self._integrity_exc = psycopg.IntegrityError
            # prepare_threshold=None wajib untuk Supabase Transaction Pooler (port 6543 / PgBouncer)
            self._conn = psycopg.connect(
                settings.database_url.strip(),
                row_factory=dict_row,
                connect_timeout=10,
                prepare_threshold=None,
            )
        else:
            db_path = get_db_path()
            db_path.parent.mkdir(parents=True, exist_ok=True)
            conn = sqlite3.connect(db_path, timeout=10.0)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON;")
            self._conn = conn
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        if self._conn is not None:
            if exc_type is not None:
                try:
                    self._conn.rollback()
                except Exception:
                    pass
            self._conn.close()
            self._conn = None

    def execute(self, sql: str, params: Sequence[Any] = ()) -> Any:
        adapted = adapt_sql(sql, self.postgres)
        try:
            return self._conn.execute(adapted, tuple(params))
        except self._integrity_exc as exc:
            raise DbIntegrityError(str(exc)) from exc

    def commit(self) -> None:
        self._conn.commit()


def get_connection() -> DatabaseSession:
    return DatabaseSession()


def init_db() -> None:
    """Inisialisasi tabel users dan journal_entries secara idempoten."""
    global _PG_INITIALIZED
    if is_postgres_configured() and _PG_INITIALIZED:
        return

    with get_connection() as db:
        if not db.postgres:
            db.execute("PRAGMA journal_mode = WAL;")
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                display_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )
        if db.postgres:
            db.execute("ALTER TABLE users DROP COLUMN IF EXISTS preferred_focus;")
        else:
            cols = db.execute("PRAGMA table_info(users);").fetchall()
            if any(col["name"] == "preferred_focus" for col in cols):
                db.execute("ALTER TABLE users DROP COLUMN preferred_focus;")
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS journal_entries (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                mood_hint TEXT NOT NULL,
                text TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                risk_score INTEGER NOT NULL,
                response_json TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );
            """
        )
        db.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_journal_user_created
            ON journal_entries (user_id, created_at DESC);
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS tadabbur_messages (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                generation_mode TEXT,
                source_ids_json TEXT NOT NULL DEFAULT '[]',
                stop_self_reflection INTEGER NOT NULL DEFAULT 0,
                disclaimer TEXT,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );
            """
        )
        db.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_tadabbur_user_created
            ON tadabbur_messages (user_id, created_at DESC);
            """
        )
        db.commit()

    if is_postgres_configured():
        _PG_INITIALIZED = True
