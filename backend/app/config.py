"""应用配置：环境变量 + .env 加载。"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    DEEPSEEK_API_KEY: str = ""
    DEEPSEEK_BASE_URL: str = "https://api.deepseek.com"
    TAVILY_API_KEY: str = ""
    JWT_SECRET: str = "dev-secret-change-me"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    DATABASE_URL: str = "mysql+pymysql://root:deepseek123@127.0.0.1:3306/deepseek_chat?charset=utf8mb4"
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"
    MAX_CONTEXT_MESSAGES: int = 20
    WEB_MAX_RESULTS: int = 5
    CHAT_TIMEOUT_SECONDS: int = 120


settings = Settings()