"""Authentication service — JWT tokens, password hashing, user CRUD."""

import logging
import unicodedata
from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import (
    AccountLockedError,
    AuthenticationError,
    AuthorizationError,
    ConflictError,
)
from app.models.user import User

logger = logging.getLogger(__name__)


def _normalize_email(email: str) -> str:
    """Normalize email: NFKC unicode normalization + lowercase."""
    return unicodedata.normalize("NFKC", email).lower()


class AuthService:
    """Handles authentication, token management, and user CRUD."""

    def __init__(self) -> None:
        self._hasher = PasswordHash((
            Argon2Hasher(time_cost=2, memory_cost=19456, parallelism=1),
        ))
        # Pre-compute a dummy hash for anti-enumeration timing
        self._dummy_hash = self._hasher.hash("dummy-password-for-timing")

    # ========================================================================
    # Password hashing
    # ========================================================================

    def hash_password(self, password: str) -> str:
        return self._hasher.hash(password)

    def verify_password(self, password: str, hashed: str) -> bool:
        return self._hasher.verify(password, hashed)

    # ========================================================================
    # JWT tokens
    # ========================================================================

    def create_access_token(self, user: User) -> str:
        now = datetime.now(UTC)
        payload = {
            "sub": str(user.id),
            "tv": user.token_version,
            "type": "access",
            "iat": now,
            "exp": now + timedelta(minutes=settings.jwt_access_token_expire_minutes),
        }
        return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

    def create_refresh_token(self, user: User) -> str:
        now = datetime.now(UTC)
        payload = {
            "sub": str(user.id),
            "tv": user.token_version,
            "type": "refresh",
            "iat": now,
            "exp": now + timedelta(days=settings.jwt_refresh_token_expire_days),
        }
        return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

    async def verify_access_token(self, token: str, db: AsyncSession) -> User:
        """Decode and verify an access token, returning the user."""
        return await self._verify_token(token, db, expected_type="access")

    async def verify_refresh_token(self, token: str, db: AsyncSession) -> User:
        """Decode and verify a refresh token, returning the user."""
        return await self._verify_token(token, db, expected_type="refresh")

    async def _verify_token(
        self, token: str, db: AsyncSession, *, expected_type: str
    ) -> User:
        """Shared logic for decoding and verifying a JWT token."""
        label = "Refresh token" if expected_type == "refresh" else "Token"
        try:
            payload = jwt.decode(
                token,
                settings.jwt_secret_key,
                algorithms=[settings.jwt_algorithm],
            )
        except jwt.ExpiredSignatureError:
            raise AuthenticationError(f"{label} expired")
        except jwt.InvalidTokenError as exc:
            logger.warning("JWT decode failed (%s): %s — token[:40]=%s", type(exc).__name__, exc, token[:40])
            raise AuthenticationError(f"Invalid {expected_type} token")

        if payload.get("type") != expected_type:
            raise AuthenticationError("Invalid token type")

        user_id = payload.get("sub")
        if not user_id:
            raise AuthenticationError("Invalid token")

        user = await self.get_user_by_id(db, int(user_id))
        if not user:
            raise AuthenticationError("User not found")

        if not user.is_active:
            raise AuthenticationError("Account disabled")

        if user.token_version != payload.get("tv"):
            raise AuthenticationError(f"{label} revoked")

        return user

    # ========================================================================
    # Authentication
    # ========================================================================

    async def authenticate(
        self, email: str, password: str, db: AsyncSession
    ) -> User:
        """Authenticate user by email and password."""
        user = await self._get_user_by_email(db, _normalize_email(email))

        if not user:
            # Anti-enumeration: hash dummy to keep timing constant
            self._hasher.verify("dummy", self._dummy_hash)
            raise AuthenticationError("Credenciales incorrectas")

        # Check lockout
        if user.locked_until:
            locked = datetime.fromisoformat(user.locked_until)
            if locked.tzinfo is None:
                locked = locked.replace(tzinfo=UTC)
            if datetime.now(UTC) < locked:
                remaining = int((locked - datetime.now(UTC)).total_seconds() / 60) + 1
                raise AccountLockedError(retry_after_minutes=remaining)
            else:
                # Lockout expired — reset counters
                user.failed_login_attempts = 0
                user.locked_until = None
                await db.flush()

        if not user.is_active:
            # Still hash to maintain timing
            self._hasher.verify("dummy", self._dummy_hash)
            raise AuthenticationError("Credenciales incorrectas")

        if not self.verify_password(password, user.hashed_password):
            # Increment failed attempts
            user.failed_login_attempts += 1
            if user.failed_login_attempts >= settings.auth_lockout_threshold:
                user.locked_until = (
                    datetime.now(UTC)
                    + timedelta(minutes=settings.auth_lockout_duration_minutes)
                ).isoformat()
                logger.warning(f"Account locked: {email}")
            user.updated_at = datetime.now(UTC).isoformat()
            # Commit counter changes before raising — otherwise the session
            # rollback in get_auth_db() would discard them.
            await db.commit()
            raise AuthenticationError("Credenciales incorrectas")

        # Success — reset counters
        user.failed_login_attempts = 0
        user.locked_until = None
        user.updated_at = datetime.now(UTC).isoformat()
        await db.flush()

        return user

    # ========================================================================
    # User CRUD
    # ========================================================================

    async def create_user(
        self,
        db: AsyncSession,
        username: str,
        email: str,
        password: str,
        role: str = "viewer",
    ) -> User:
        """Create a new user."""
        normalized_email = _normalize_email(email)

        # Check for duplicates before insert
        existing = await db.execute(
            select(User).where(
                or_(User.username == username, User.email == normalized_email)
            )
        )
        conflict = existing.scalar_one_or_none()
        if conflict:
            if conflict.username == username:
                raise ConflictError(f"Username '{username}' already exists")
            raise ConflictError(f"Email '{normalized_email}' already exists")

        now = datetime.now(UTC).isoformat()
        user = User(
            username=username,
            email=normalized_email,
            hashed_password=self.hash_password(password),
            role=role,
            is_active=1,
            token_version=0,
            failed_login_attempts=0,
            locked_until=None,
            created_at=now,
            updated_at=now,
        )
        db.add(user)
        await db.flush()
        await db.refresh(user)
        return user

    async def update_user(
        self,
        db: AsyncSession,
        user_id: int,
        email: str | None = None,
        role: str | None = None,
        is_active: bool | None = None,
    ) -> User:
        """Update user fields (admin operation)."""
        user = await self.get_user_by_id(db, user_id)
        if not user:
            raise AuthenticationError("User not found")

        if email is not None:
            user.email = _normalize_email(email)
        if role is not None:
            user.role = role
        if is_active is not None:
            user.is_active = 1 if is_active else 0
        user.updated_at = datetime.now(UTC).isoformat()
        await db.flush()
        await db.refresh(user)
        return user

    async def change_password(
        self,
        db: AsyncSession,
        user: User,
        current_password: str,
        new_password: str,
    ) -> None:
        """Change user's own password (requires current password)."""
        if not self.verify_password(current_password, user.hashed_password):
            raise AuthenticationError("Current password is incorrect")

        user.hashed_password = self.hash_password(new_password)
        user.token_version += 1  # Revoke all existing tokens
        user.updated_at = datetime.now(UTC).isoformat()
        await db.flush()

    async def admin_reset_password(
        self,
        db: AsyncSession,
        user_id: int,
        new_password: str,
    ) -> None:
        """Admin reset password for another user."""
        user = await self.get_user_by_id(db, user_id)
        if not user:
            raise AuthenticationError("User not found")

        user.hashed_password = self.hash_password(new_password)
        user.token_version += 1
        user.failed_login_attempts = 0
        user.locked_until = None
        user.updated_at = datetime.now(UTC).isoformat()
        await db.flush()

    async def delete_user(self, db: AsyncSession, user_id: int) -> None:
        """Delete a user."""
        user = await self.get_user_by_id(db, user_id)
        if not user:
            raise AuthenticationError("User not found")
        await db.delete(user)
        await db.flush()

    async def list_users(self, db: AsyncSession) -> list[User]:
        """List all users."""
        result = await db.execute(select(User).order_by(User.id))
        return list(result.scalars().all())

    async def get_user_by_id(self, db: AsyncSession, user_id: int) -> User | None:
        """Get user by ID."""
        result = await db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

    async def _get_user_by_email(self, db: AsyncSession, email: str) -> User | None:
        """Get user by email (expects already-normalized email)."""
        result = await db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def increment_token_version(self, db: AsyncSession, user: User) -> None:
        """Increment token version to revoke all existing tokens."""
        user.token_version += 1
        user.updated_at = datetime.now(UTC).isoformat()
        await db.flush()


# Singleton
auth_service = AuthService()
