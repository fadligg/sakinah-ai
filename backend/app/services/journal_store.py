import json
import secrets
from datetime import datetime, timezone
from fastapi import HTTPException, status
from app.database import get_connection
from app.schemas import (
    JournalAnalyzeResponse,
    JournalHistorySignal,
    JournalRiskLevel,
    SavedJournalEntry,
)


def save_user_journal_entry(
    user_id: str,
    mood_hint: str,
    text: str,
    response: JournalAnalyzeResponse,
) -> SavedJournalEntry:
    entry_id = secrets.token_hex(12)
    created_at = datetime.now(timezone.utc).isoformat()
    payload_json = response.model_dump_json()

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO journal_entries (
                id, user_id, created_at, mood_hint, text, risk_level, risk_score, response_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                entry_id,
                user_id,
                created_at,
                mood_hint or "-",
                text,
                response.risk_level,
                response.risk_score,
                payload_json,
            ),
        )
        conn.commit()

    return SavedJournalEntry(
        id=entry_id,
        created_at=created_at,
        mood_hint=mood_hint or "-",
        text=text,
        response=response,
    )


def list_user_journal_entries(user_id: str, limit: int = 30) -> list[SavedJournalEntry]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, created_at, mood_hint, text, response_json
            FROM journal_entries
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()

    entries: list[SavedJournalEntry] = []
    for row in rows:
        parsed_resp = JournalAnalyzeResponse(**json.loads(row["response_json"]))
        entries.append(
            SavedJournalEntry(
                id=row["id"],
                created_at=row["created_at"],
                mood_hint=row["mood_hint"],
                text=row["text"],
                response=parsed_resp,
            )
        )
    return entries


def get_recent_user_signals(user_id: str, limit: int = 6) -> list[JournalHistorySignal]:
    """Mengembalikan sinyal skor riwayat pengguna terurut dari terlama ke terbaru."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT risk_level, risk_score
            FROM journal_entries
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()

    signals: list[JournalHistorySignal] = []
    for row in reversed(rows):
        level: JournalRiskLevel = row["risk_level"]
        signals.append(
            JournalHistorySignal(
                risk_level=level,
                risk_score=int(row["risk_score"]),
            )
        )
    return signals


def delete_user_journal_entry(user_id: str, entry_id: str) -> None:
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM journal_entries WHERE id = ? AND user_id = ?",
            (entry_id, user_id),
        )
        conn.commit()
    if cursor.rowcount == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Catatan jurnal tidak ditemukan atau bukan milik akun Anda.",
        )


def clear_user_journal_entries(user_id: str) -> None:
    with get_connection() as conn:
        conn.execute("DELETE FROM journal_entries WHERE user_id = ?", (user_id,))
        conn.commit()
