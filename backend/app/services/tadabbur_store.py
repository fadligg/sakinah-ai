import json
import secrets
from datetime import datetime, timedelta, timezone
from app.database import get_connection
from app.schemas import SavedTadabburMessage, TadabburChatResponse
from app.services.rag_service import rag_service
from app.services.safety_guardrails import load_help_directory


def save_tadabbur_exchange(
    user_id: str,
    user_text: str,
    reply_resp: TadabburChatResponse,
) -> None:
    """
    Menyimpan pasangan pesan user + balasan asisten ke DB dalam satu transaksi.
    Selisih 1 ms memastikan urutan kronologis selalu konsisten saat diambil kembali.
    """
    now = datetime.now(timezone.utc)
    user_ts = now.isoformat()
    assistant_ts = (now + timedelta(milliseconds=1)).isoformat()

    user_msg_id = secrets.token_hex(12)
    assistant_msg_id = secrets.token_hex(12)
    source_ids_json = json.dumps([item.id for item in reply_resp.sources])

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO tadabbur_messages (
                id, user_id, created_at, role, content, generation_mode,
                source_ids_json, stop_self_reflection, disclaimer
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_msg_id, user_id, user_ts, "user", user_text, None, "[]", 0, None),
        )
        conn.execute(
            """
            INSERT INTO tadabbur_messages (
                id, user_id, created_at, role, content, generation_mode,
                source_ids_json, stop_self_reflection, disclaimer
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                assistant_msg_id,
                user_id,
                assistant_ts,
                "assistant",
                reply_resp.reply,
                reply_resp.generation_mode,
                source_ids_json,
                1 if reply_resp.stop_self_reflection else 0,
                reply_resp.disclaimer,
            ),
        )
        conn.commit()


def list_tadabbur_history(user_id: str, limit: int = 30) -> list[SavedTadabburMessage]:
    """Mengambil riwayat percakapan terakhir (maks. `limit`) terurut kronologis lama -> baru."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, created_at, role, content, generation_mode,
                   source_ids_json, stop_self_reflection, disclaimer
            FROM tadabbur_messages
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()

    help_cache = None
    messages: list[SavedTadabburMessage] = []
    for row in reversed(rows):
        source_ids = json.loads(row["source_ids_json"] or "[]")
        is_crisis = bool(row["stop_self_reflection"])
        if is_crisis and help_cache is None:
            help_cache = load_help_directory()

        messages.append(
            SavedTadabburMessage(
                id=row["id"],
                role=row["role"],
                content=row["content"],
                created_at=row["created_at"],
                generation_mode=row["generation_mode"],
                sources=rag_service.get_by_ids(source_ids) if source_ids else [],
                help_resources=help_cache if is_crisis else [],
                stop_self_reflection=is_crisis,
                disclaimer=row["disclaimer"],
            )
        )
    return messages


def clear_tadabbur_history(user_id: str) -> None:
    with get_connection() as conn:
        conn.execute("DELETE FROM tadabbur_messages WHERE user_id = ?", (user_id,))
        conn.commit()
