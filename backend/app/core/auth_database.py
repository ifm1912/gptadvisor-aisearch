"""Async SQLite database for authentication."""

import logging
import os
from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Annotated

from fastapi import Depends
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

logger = logging.getLogger(__name__)

# Resolve absolute path for the auth database
_db_path = Path(settings.auth_database_path)
if not _db_path.is_absolute():
    _db_path = Path(__file__).resolve().parents[2] / _db_path

_db_url = f"sqlite+aiosqlite:///{_db_path}"

auth_engine = create_async_engine(
    _db_url,
    echo=settings.debug,
    connect_args={"check_same_thread": False},
)

auth_session_maker = async_sessionmaker(
    auth_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


async def get_auth_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency that provides an async auth database session."""
    async with auth_session_maker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


AuthDatabaseSession = Annotated[AsyncSession, Depends(get_auth_db)]


async def init_auth_db() -> None:
    """Initialize auth database: create directory, tables, set PRAGMAs."""
    # Ensure data directory exists
    _db_path.parent.mkdir(parents=True, exist_ok=True)

    async with auth_engine.begin() as conn:
        # Set WAL mode and foreign keys
        await conn.execute(text("PRAGMA journal_mode=WAL"))
        await conn.execute(text("PRAGMA foreign_keys=ON"))

        # Create users table
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                email TEXT NOT NULL UNIQUE,
                hashed_password TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'viewer' CHECK(role IN ('admin', 'viewer')),
                is_active INTEGER NOT NULL DEFAULT 1,
                token_version INTEGER NOT NULL DEFAULT 0,
                failed_login_attempts INTEGER NOT NULL DEFAULT 0,
                locked_until TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
        """))

        # Create indexes
        await conn.execute(text(
            "CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)"
        ))
        await conn.execute(text(
            "CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)"
        ))

    # Set file permissions (Unix only)
    try:
        os.chmod(_db_path, 0o600)
    except OSError:
        pass  # Windows or permission issue

    logger.info(f"Auth database initialized at {_db_path}")
