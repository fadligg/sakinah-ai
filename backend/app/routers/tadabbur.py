from fastapi import APIRouter, Depends, HTTPException, status
from app.config import settings
from app.schemas import (
    TadabburChatRequest,
    TadabburChatResponse,
    TadabburHistoryResponse,
    TadabburSearchRequest,
    TadabburSearchResponse,
    TadabburSyncResponse,
    UserPublic,
)
from app.services.auth_service import get_optional_current_user, require_current_user
from app.services.opensource_rag_sync import sync_corpus_from_opensource_apis
from app.services.rag_service import rag_service
from app.services.tadabbur_chat_service import generate_tadabbur_chat_reply
from app.services.tadabbur_store import (
    clear_tadabbur_history,
    list_tadabbur_history,
    save_tadabbur_exchange,
)

router = APIRouter(prefix="/api/v1/tadabbur", tags=["Tadabbur RAG"])


@router.post("/chat", response_model=TadabburChatResponse)
async def chat_tadabbur(
    payload: TadabburChatRequest,
    current_user: UserPublic | None = Depends(get_optional_current_user),
) -> TadabburChatResponse:
    """
    Endpoint percakapan bergaya ChatGPT dengan dasar RAG Al-Qur'an & Hadis
    serta safety guardrails sebelum generasi teks.
    Jika pengguna sudah masuk, percakapan disimpan privat ke akunnya.
    """
    chat_resp = await generate_tadabbur_chat_reply(
        payload.messages,
        top_k=payload.top_k,
        display_name=current_user.display_name if current_user else None,
    )
    if current_user is not None:
        latest_user_msg = next(
            (m.content for m in reversed(payload.messages) if m.role == "user"),
            payload.messages[-1].content,
        )
        save_tadabbur_exchange(current_user.id, latest_user_msg, chat_resp)
    return chat_resp


@router.get("/history", response_model=TadabburHistoryResponse)
def get_tadabbur_history(
    current_user: UserPublic = Depends(require_current_user),
) -> TadabburHistoryResponse:
    """Mengambil riwayat percakapan Tadabbur privat milik akun pengguna."""
    return TadabburHistoryResponse(
        messages=list_tadabbur_history(current_user.id, limit=30)
    )


@router.delete("/history")
def delete_tadabbur_history(
    current_user: UserPublic = Depends(require_current_user),
) -> dict[str, str]:
    """Menghapus seluruh riwayat percakapan Tadabbur milik akun pengguna."""
    clear_tadabbur_history(current_user.id)
    return {"message": "Riwayat percakapan Tadabbur berhasil dihapus."}


@router.post("/search", response_model=TadabburSearchResponse)
def search_tadabbur(payload: TadabburSearchRequest) -> TadabburSearchResponse:
    """Mengambil ayat, hadis, atau doa yang relevan dari korpus terkurasi."""
    results = rag_service.search(payload.query, top_k=payload.top_k)
    return TadabburSearchResponse(
        query=payload.query,
        total_found=len(results),
        results=results,
        note="Seluruh rujukan diambil dari korpus terkurasi Sakinah-AI (EQuran.id API v2 & fawazahmed0/hadith-api) beserta metadata sumbernya.",
    )


@router.post("/sync", response_model=TadabburSyncResponse)
def sync_tadabbur_corpus() -> TadabburSyncResponse:
    """Menyinkronkan ulang korpus RAG dari API open-source Al-Qur'an dan Hadis."""
    if settings.app_env == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Endpoint sync korpus hanya tersedia pada mode development lokal.",
        )
    try:
        summary = sync_corpus_from_opensource_apis()
        return TadabburSyncResponse(**summary)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Gagal menyinkronkan dari API eksternal; korpus lokal tetap digunakan. ({exc})",
        ) from exc
