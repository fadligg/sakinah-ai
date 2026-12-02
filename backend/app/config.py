from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Konfigurasi aplikasi backend Sakinah-AI."""

    app_name: str = "Sakinah-AI Backend"
    app_env: str = "development"
    cors_origins: str = "http://localhost:3000"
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
