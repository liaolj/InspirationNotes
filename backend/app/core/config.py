from functools import lru_cache
from typing import List

from pydantic import BaseSettings, Field


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = Field("Inspiration Notes API", description="Application name")
    debug: bool = Field(False, description="Enable debug logging")
    api_prefix: str = Field("/api/v1", description="Base API prefix")

    # Database
    database_url: str = Field(
        "sqlite+aiosqlite:///./inspiration_notes.db",
        description="SQLAlchemy database URL",
    )

    # CORS
    cors_origins: List[str] = Field(default_factory=list, description="Allowed CORS origins")

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    """Return a cached settings instance."""

    return Settings()
