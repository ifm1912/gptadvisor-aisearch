"""Admin endpoints — user CRUD (admin only)."""

import logging

from fastapi import APIRouter, Request

from app.api.dependencies import AdminUser
from app.core.auth_database import AuthDatabaseSession
from app.core.exceptions import AuthorizationError
from app.schemas.auth import (
    AdminResetPasswordRequest,
    UserCreateRequest,
    UserResponse,
    UserUpdateRequest,
)
from app.services.auth_service import auth_service

logger = logging.getLogger(__name__)

router = APIRouter()


def _user_to_response(user) -> UserResponse:
    return UserResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        is_active=bool(user.is_active),
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


@router.get(
    "/users",
    response_model=list[UserResponse],
    summary="List all users",
)
async def list_users(
    admin: AdminUser,
    db: AuthDatabaseSession,
) -> list[UserResponse]:
    """List all users (admin only)."""
    users = await auth_service.list_users(db)
    return [_user_to_response(u) for u in users]


@router.post(
    "/users",
    response_model=UserResponse,
    status_code=201,
    summary="Create user",
)
async def create_user(
    request: Request,
    request_body: UserCreateRequest,
    admin: AdminUser,
    db: AuthDatabaseSession,
) -> UserResponse:
    """Create a new user (admin only)."""
    if not request.headers.get("X-Requested-With"):
        from app.core.exceptions import AuthenticationError
        raise AuthenticationError("Missing X-Requested-With header")

    user = await auth_service.create_user(
        db=db,
        username=request_body.username,
        email=request_body.email,
        password=request_body.password,
        role=request_body.role,
    )
    return _user_to_response(user)


@router.get(
    "/users/{user_id}",
    response_model=UserResponse,
    summary="Get user detail",
)
async def get_user(
    user_id: int,
    admin: AdminUser,
    db: AuthDatabaseSession,
) -> UserResponse:
    """Get user by ID (admin only)."""
    from app.core.exceptions import AuthenticationError

    user = await auth_service.get_user_by_id(db, user_id)
    if not user:
        raise AuthenticationError("User not found")
    return _user_to_response(user)


@router.put(
    "/users/{user_id}",
    response_model=UserResponse,
    summary="Update user",
)
async def update_user(
    user_id: int,
    request: Request,
    request_body: UserUpdateRequest,
    admin: AdminUser,
    db: AuthDatabaseSession,
) -> UserResponse:
    """Update user fields (admin only)."""
    if not request.headers.get("X-Requested-With"):
        from app.core.exceptions import AuthenticationError
        raise AuthenticationError("Missing X-Requested-With header")

    user = await auth_service.update_user(
        db=db,
        user_id=user_id,
        email=request_body.email,
        role=request_body.role,
        is_active=request_body.is_active,
    )
    return _user_to_response(user)


@router.delete(
    "/users/{user_id}",
    summary="Delete user",
)
async def delete_user(
    user_id: int,
    request: Request,
    admin: AdminUser,
    db: AuthDatabaseSession,
) -> dict:
    """Delete a user (admin only, cannot delete self)."""
    if not request.headers.get("X-Requested-With"):
        from app.core.exceptions import AuthenticationError
        raise AuthenticationError("Missing X-Requested-With header")

    # Prevent self-deletion
    if admin.id == user_id:
        raise AuthorizationError("Cannot delete your own account")

    await auth_service.delete_user(db, user_id)
    return {"message": "User deleted"}


@router.post(
    "/users/{user_id}/reset-password",
    summary="Reset user password",
)
async def reset_password(
    user_id: int,
    request: Request,
    request_body: AdminResetPasswordRequest,
    admin: AdminUser,
    db: AuthDatabaseSession,
) -> dict:
    """Reset another user's password (admin only)."""
    if not request.headers.get("X-Requested-With"):
        from app.core.exceptions import AuthenticationError
        raise AuthenticationError("Missing X-Requested-With header")

    await auth_service.admin_reset_password(
        db=db,
        user_id=user_id,
        new_password=request_body.new_password,
    )
    return {"message": "Password reset successfully"}
