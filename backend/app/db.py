from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str
    auth_secret_key: str
    auth_allowed_origins: str = "http://127.0.0.1:8000,http://localhost:8000,http://localhost:3000,http://127.0.0.1:3000"
    auth_cookie_secure: bool = False

settings = Settings()
engine = create_engine(settings.database_url, pool_pre_ping=True)

class Base(DeclarativeBase):
    pass