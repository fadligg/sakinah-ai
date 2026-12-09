import base64
import hashlib
import hmac
import json
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from fastapi import HTTPException, Request, status
from app.config import settings
from app.database import DbIntegrityError, get_connection
from app.schemas import UserPublic

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
SECRET_FILE = DATA_DIR / ".app_secret.key"
_CACHED_SECRET: bytes | None = None


def _get_signing_secret() -> bytes:
    """Mengambil kunci rahasia dari environment atau file lokal dev yang di-gitignore."""
    global _CACHED_SECRET
    if settings.auth_secret_key.strip():
        return settings.auth_secret_key.strip().encode("utf-8")
    if settings.app_env == "production":
        raise RuntimeError(
            "AUTH_SECRET_KEY wajib diisi pada environment production."
        )
    if _CACHED_SECRET is not None:
        return _CACHED_SECRET

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if SECRET_FILE.exists():
        secret_text = SECRET_FILE.read_text(encoding="utf-8").strip()
        if secret_text:
            _CACHED_SECRET = secret_text.encode("utf-8")
            return _CACHED_SECRET

    generated = secrets.token_urlsafe(48)
    SECRET_FILE.write_text(generated, encoding="utf-8")
    _CACHED_SECRET = generated.encode("utf-8")
    return _CACHED_SECRET


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(encoded: str) -> bytes:
    padding = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode(encoded + padding)


def hash_password(password: str) -> str:
    """Menghasilkan hash kata sandi dengan scrypt + random salt 16 byte."""
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=16384,
        r=8,
        p=1,
        dklen=32,
    )
    return f"scrypt${_b64url_encode(salt)}${_b64url_encode(digest)}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Memverifikasi kata sandi secara constant-time."""
    try:
        scheme, salt_b64, digest_b64 = stored_hash.split("$", 2)
        if scheme != "scrypt":
            return False
        salt = _b64url_decode(salt_b64)
        expected = _b64url_decode(digest_b64)
        candidate = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=16384,
            r=8,
            p=1,
            dklen=len(expected),
        )
        return hmac.compare_digest(candidate, expected)
    except Exception:
        return False


_DUMMY_HASH = hash_password("TimingSafePlaceholder123!")


def create_session_token(user_id: str) -> str:
    """Membuat token sesi bertanda tangan HMAC-SHA256."""
    now = int(time.time())
    payload = {
        "sub": user_id,
        "iat": now,
        "exp": now + (settings.session_expire_hours * 3600),
        "jti": secrets.token_hex(8),
    }
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(_get_signing_secret(), payload_b64.encode("ascii"), hashlib.sha256).digest()
    return f"{payload_b64}.{_b64url_encode(sig)}"


def verify_session_token(token: str) -> str | None:
    """Memvalidasi tanda tangan dan masa berlaku token sesi; mengembalikan user_id atau None."""
    try:
        parts = token.split(".")
        if len(parts) != 2:
            return None
        payload_b64, sig_b64 = parts
        expected_sig = hmac.new(
            _get_signing_secret(),
            payload_b64.encode("ascii"),
            hashlib.sha256,
        ).digest()
        provided_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(provided_sig, expected_sig):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if int(payload.get("exp", 0)) <= int(time.time()):
            return None
        sub = payload.get("sub")
        return str(sub) if isinstance(sub, str) and sub else None
    except Exception:
        return None


class SlidingWindowRateLimiter:
    """Pembatas laju sederhana per IP untuk mencegah brute-force login/register."""

    def __init__(self, max_requests: int = 15, window_seconds: int = 300) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        now = time.monotonic()
        bucket = self._hits[key]
        cutoff = now - self.window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Terlalu banyak percobaan. Silakan tunggu beberapa menit lalu coba lagi.",
            )
        bucket.append(now)

    def reset(self) -> None:
        self._hits.clear()


auth_rate_limiter = SlidingWindowRateLimiter()


def _row_to_user(row: Any) -> UserPublic:
    return UserPublic(
        id=row["id"],
        display_name=row["display_name"],
        email=row["email"],
        preferred_focus=row["preferred_focus"],
        created_at=row["created_at"],
    )


def create_user(
    display_name: str,
    email: str,
    password: str,
    preferred_focus: str = "Ketenangan Hati & Ibadah",
) -> UserPublic:
    user_id = secrets.token_hex(16)
    created_at = datetime.now(timezone.utc).isoformat()
    pw_hash = hash_password(password)
    try:
        with get_connection() as conn:
            conn.execute(
                """
                INSERT INTO users (id, display_name, email, password_hash, preferred_focus, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (user_id, display_name, email.lower(), pw_hash, preferred_focus, created_at),
            )
            conn.commit()
    except DbIntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email sudah terdaftar. Silakan masuk atau gunakan email lain.",
        ) from exc

    return UserPublic(
        id=user_id,
        display_name=display_name,
        email=email.lower(),
        preferred_focus=preferred_focus,
        created_at=created_at,
    )


def authenticate_user(email: str, password: str) -> UserPublic | None:
    normalized_email = email.strip().lower()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()

    if row is None:
        # Jalankan verifikasi dummy untuk menjaga waktu respons tetap seragam
        verify_password(password, _DUMMY_HASH)
        return None

    if not verify_password(password, row["password_hash"]):
        return None

    return _row_to_user(row)


def get_user_by_id(user_id: str) -> UserPublic | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
    return _row_to_user(row) if row else None


def update_user_preferences(
    user_id: str,
    display_name: str,
    preferred_focus: str,
) -> UserPublic:
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE users
            SET display_name = ?, preferred_focus = ?
            WHERE id = ?
            """,
            (display_name, preferred_focus, user_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pengguna tidak ditemukan.")
    return _row_to_user(row)


def delete_user_account(user_id: str) -> None:
    with get_connection() as conn:
        conn.execute("DELETE FROM journal_entries WHERE user_id = ?", (user_id,))
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
        conn.commit()


def get_optional_current_user(request: Request) -> UserPublic | None:
    token = request.cookies.get(settings.session_cookie_name)
    if not token:
        return None
    user_id = verify_session_token(token)
    if not user_id:
        return None
    return get_user_by_id(user_id)


def require_current_user(request: Request) -> UserPublic:
    user = get_optional_current_user(request)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.",
        )
    return user
