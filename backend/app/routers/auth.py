from fastapi import APIRouter, Depends, Request, Response, status
from app.config import settings
from app.schemas import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UpdatePreferencesRequest,
    UserPublic,
)
from app.services.auth_service import (
    auth_rate_limiter,
    authenticate_user,
    create_session_token,
    create_user,
    delete_user_account,
    require_current_user,
    update_user_preferences,
)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication & Privacy"])


def _cookie_secure() -> bool:
    return settings.app_env == "production" or settings.session_cookie_samesite == "none"


def _set_session_cookie(response: Response, user_id: str) -> None:
    token = create_session_token(user_id)
    response.set_cookie(
        key=settings.session_cookie_name,
        value=token,
        max_age=settings.session_expire_hours * 3600,
        httponly=True,
        samesite=settings.session_cookie_samesite,
        secure=_cookie_secure(),
        path="/",
    )


def _clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.session_cookie_name,
        httponly=True,
        samesite=settings.session_cookie_samesite,
        secure=_cookie_secure(),
        path="/",
    )


def _client_key(request: Request, action: str) -> str:
    host = request.client.host if request.client else "unknown"
    return f"{action}:{host}"


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, response: Response) -> AuthResponse:
    auth_rate_limiter.check(_client_key(request, "register"))
    user = create_user(
        display_name=payload.display_name,
        email=payload.email,
        password=payload.password,
        preferred_focus=payload.preferred_focus,
    )
    _set_session_cookie(response, user.id)
    return AuthResponse(user=user, message="Akun berhasil dibuat. Selamat datang di Sakinah-AI.")


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, request: Request, response: Response) -> AuthResponse:
    auth_rate_limiter.check(_client_key(request, "login"))
    user = authenticate_user(payload.email, payload.password)
    if user is None:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau kata sandi salah.",
        )
    _set_session_cookie(response, user.id)
    return AuthResponse(user=user, message="Berhasil masuk ke ruang refleksi pribadimu.")


@router.post("/logout")
def logout(response: Response) -> dict[str, str]:
    _clear_session_cookie(response)
    return {"message": "Berhasil keluar dari sesi akun."}


@router.get("/me", response_model=UserPublic)
def get_me(current_user: UserPublic = Depends(require_current_user)) -> UserPublic:
    return current_user


@router.patch("/preferences", response_model=UserPublic)
def update_preferences(
    payload: UpdatePreferencesRequest,
    current_user: UserPublic = Depends(require_current_user),
) -> UserPublic:
    return update_user_preferences(
        user_id=current_user.id,
        display_name=payload.display_name,
        preferred_focus=payload.preferred_focus,
    )


@router.delete("/me")
def delete_my_account(
    response: Response,
    current_user: UserPublic = Depends(require_current_user),
) -> dict[str, str]:
    delete_user_account(current_user.id)
    _clear_session_cookie(response)
    return {"message": "Akun beserta seluruh riwayat jurnal Anda telah dihapus permanen."}
