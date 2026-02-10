"""Shared API dependencies."""

from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth_database import get_auth_db
from app.core.database import get_db
from app.core.exceptions import AuthenticationError, AuthorizationError
from app.models.user import User
from app.services.auth_service import auth_service

# Type alias for database session dependency
DatabaseDep = Annotated[AsyncSession, Depends(get_db)]


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_auth_db),
) -> User:
    """Extract and verify access token from httpOnly cookie."""
    access_token = request.cookies.get("access_token")
    if not access_token:
        raise AuthenticationError("Not authenticated")

    # CSRF protection: require X-Requested-With header on mutations
    if request.method in ("POST", "PUT", "DELETE", "PATCH"):
        if not request.headers.get("X-Requested-With"):
            raise AuthenticationError("Missing X-Requested-With header")

    user = await auth_service.verify_access_token(access_token, db)
    return user


async def require_admin(
    user: User = Depends(get_current_user),
) -> User:
    """Require the current user to be an admin."""
    if user.role != "admin":
        raise AuthorizationError("Admin access required")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
AdminUser = Annotated[User, Depends(require_admin)]
