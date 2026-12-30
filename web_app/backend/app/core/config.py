from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Holistic Interview Intelligence"
    ENVIRONMENT: str = "development"  # development | production

    # Database (SQLite for local dev, PostgreSQL for production)
    SQLALCHEMY_DATABASE_URI: str = "sqlite:///./interview.db"

    # Security
    SECRET_KEY: str = "your-secret-key-for-development"  # Override in production .env
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # CORS (comma-separated allowed frontend origins, or "*" for open access)
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Storage
    UPLOAD_DIR: str = "uploads"

    # OAuth 2.0 Social Login (GitHub, Google, Microsoft)
    FRONTEND_URL: str = ""
    BACKEND_URL: str = ""
    GITHUB_CLIENT_ID: str = ""
    GITHUB_CLIENT_SECRET: str = ""
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    MICROSOFT_CLIENT_ID: str = ""
    MICROSOFT_CLIENT_SECRET: str = ""
    MICROSOFT_TENANT_ID: str = "common"

    # AI & External Keys
    OPENAI_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "google/gemini-3.1-flash-lite"
    GEMINI_API_KEY: str = ""
    GOOGLE_BOOKS_API_KEY: str = ""

    @property
    def cors_origins_list(self) -> List[str]:
        raw = (self.CORS_ORIGINS or "").strip()
        if not raw or raw == "*":
            return ["*"]
        return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()
