from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables and .env file."""

    app_name: str = "Multimodal Construction Intelligence Platform"
    app_version: str = "1.0.0"

    llm_provider: Literal["gemini", "openai", "demo"] = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    allow_demo_fallback: bool = True

    data_dir: str = "./data"
    max_upload_mb: int = 10
    default_currency: Literal["INR", "USD", "EUR", "GBP", "AED"] = "INR"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def data_path(self) -> Path:
        base = Path(self.data_dir)
        if not base.is_absolute():
            backend_root = Path(__file__).resolve().parent.parent
            base = backend_root / base
        return base

    @property
    def uploads_path(self) -> Path:
        return self.data_path / "uploads"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
