from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List


class Settings(BaseSettings):
    # App settings
    APP_NAME: str = "ParentCompass API"
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = "sqlite:///./parentcompass.db"
    
    # JWT Settings
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:8080", "http://localhost:8081", "http://localhost:5173"]
    
    # OpenRouter AI Settings
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_BACKUP_API_KEY: str = ""
    OPENROUTER_MODEL: str = "tngtech/deepseek-r1t2-chimera:free"
    OPENROUTER_BACKUP_MODEL: str = "mistralai/mistral-small-3.1-24b-instruct:free"
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    
    class Config:
        env_file = ".env"


@lru_cache()
def get_settings():
    return Settings()


settings = get_settings()
