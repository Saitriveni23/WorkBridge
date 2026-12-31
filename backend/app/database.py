from pathlib import Path
import os

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError

ROOT = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT / ".env", extra="ignore")
    database_url: SecretStr = SecretStr(f"sqlite:///{ROOT / 'workbridge.db'}")
    supabase_url: str = ''
    supabase_publishable_key: str = ''
    frontend_origin: str = "http://localhost:3000"


settings = (Settings(_env_file=None, database_url=f"sqlite:///{ROOT / 'demo.db'}",
                     frontend_origin="http://localhost:3000")
            if os.getenv("WORKBRIDGE_LOCAL_DEMO") == "1" else Settings())


def build_engine(dsn: str):
    try:
        url = make_url(dsn)
    except (ArgumentError, ValueError):
        raise ValueError("Invalid database connection string. Check URL encoding.") from None
    if url.drivername in ("postgres", "postgresql"):
        url = url.set(drivername="postgresql+psycopg")
    if url.get_backend_name() == "postgresql":
        options = {"connect_timeout": 7}
        if (url.host or "").endswith((".supabase.com", ".supabase.co")):
            if url.query.get("sslmode") not in {"verify-ca", "verify-full"}:
                options["sslmode"] = "require"
        return create_engine(url, pool_pre_ping=True, hide_parameters=True, connect_args=options)
    if url.drivername != "sqlite":
        raise ValueError("Use SQLite or PostgreSQL")

    engine = create_engine(url)

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

    return engine


engine = build_engine(settings.database_url.get_secret_value())

