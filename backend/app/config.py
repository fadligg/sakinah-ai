from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Konfigurasi aplikasi backend Sakinah-AI."""

    app_name: str = "Sakinah-AI Backend"
    app_env: str = "development"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    auth_secret_key: str = ""
    session_cookie_name: str = "sakinah_session"
    session_cookie_samesite: Literal["lax", "none", "strict"] = "lax"
    session_expire_hours: int = 168  # 7 hari
    database_url: str = ""
    db_path: str = ""
    llm_api_url: str = "https://api.groq.com/openai/v1/chat/completions"
    llm_api_key: str = ""
    llm_model: str = "llama-3.3-70b-versatile"
    enable_free_keyless_llm: bool = True
    free_keyless_llm_url: str = "https://text.pollinations.ai/openai"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
