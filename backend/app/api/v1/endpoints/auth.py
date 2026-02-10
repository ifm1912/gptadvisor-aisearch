"""Authentication endpoints — login, logout, refresh, me, change password."""

import logging

from fastapi import APIRouter, Request, Response
from fastapi.responses import JSONResponse

from app.core.auth_database import AuthDatabaseSession
from app.core.config import settings
from app.core.exceptions import AuthenticationError
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    LoginResponse,
    UserResponse,
)
from app.services.auth_service import auth_service

logger = logging.getLogger(__name__)

router = APIRouter()

# Cookie config helpers
_cookie_secure = not settings.debug


def _set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    """Set httpOnly auth cookies on response."""
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=_cookie_secure,
        samesite="strict",
        path="/api",
        max_age=settings.jwt_access_token_expire_minutes * 60,
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=_cookie_secure,
        samesite="strict",
        path="/api/v1/auth/refresh",
        max_age=settings.jwt_refresh_token_expire_days * 86400,
    )


def _clear_auth_cookies(response: Response) -> None:
    """Clear auth cookies."""
    response.delete_cookie(key="access_token", path="/api")
    response.delete_cookie(key="refresh_token", path="/api/v1/auth/refresh")


@router.post(
    "/login",
    response_model=LoginResponse,
    summary="Login with username and password",
)
async def login(
    request_body: LoginRequest,
    db: AuthDatabaseSession,
) -> JSONResponse:
    """Authenticate user and set httpOnly cookies."""
    user = await auth_service.authenticate(
        email=request_body.email,
        password=request_body.password,
        db=db,
    )

    access_token = auth_service.create_access_token(user)
    refresh_token = auth_service.create_refresh_token(user)

    user_response = UserResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        is_active=bool(user.is_active),
        created_at=user.created_at,
        updated_at=user.updated_at,
    )

    response = JSONResponse(
        content=LoginResponse(user=user_response).model_dump(by_alias=True),
    )
    _set_auth_cookies(response, access_token, refresh_token)
    return response


@router.post(
    "/logout",
    summary="Logout and clear cookies",
)
async def logout(
    request: Request,
    db: AuthDatabaseSession,
) -> JSONResponse:
    """Logout: increment token_version and clear cookies."""
    access_token = request.cookies.get("access_token")
    if access_token:
        try:
            user = await auth_service.verify_access_token(access_token, db)
            await auth_service.increment_token_version(db, user)
        except AuthenticationError:
            pass  # Token already invalid, just clear cookies

    response = JSONResponse(content={"message": "Logged out"})
    _clear_auth_cookies(response)
    return response


@router.post(
    "/refresh",
    summary="Refresh access token using refresh cookie",
)
async def refresh(
    request: Request,
    db: AuthDatabaseSession,
) -> JSONResponse:
    """Rotate tokens: verify refresh token, issue new pair."""
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise AuthenticationError("No refresh token")

    user = await auth_service.verify_refresh_token(refresh_token, db)

    new_access = auth_service.create_access_token(user)
    new_refresh = auth_service.create_refresh_token(user)

    response = JSONResponse(content={"message": "Token refreshed"})
    _set_auth_cookies(response, new_access, new_refresh)
    return response


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user info",
)
async def get_me(
    request: Request,
    db: AuthDatabaseSession,
) -> UserResponse:
    """Return current user info from access token cookie."""
    access_token = request.cookies.get("access_token")
    if not access_token:
        raise AuthenticationError("Not authenticated")

    user = await auth_service.verify_access_token(access_token, db)

    return UserResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        is_active=bool(user.is_active),
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


@router.put(
    "/me/password",
    summary="Change own password",
)
async def change_password(
    request: Request,
    request_body: ChangePasswordRequest,
    db: AuthDatabaseSession,
) -> dict:
    """Change the current user's password."""
    access_token = request.cookies.get("access_token")
    if not access_token:
        raise AuthenticationError("Not authenticated")

    # CSRF check for mutations
    if not request.headers.get("X-Requested-With"):
        raise AuthenticationError("Missing X-Requested-With header")

    user = await auth_service.verify_access_token(access_token, db)

    await auth_service.change_password(
        db=db,
        user=user,
        current_password=request_body.current_password,
        new_password=request_body.new_password,
    )

    return {"message": "Password changed successfully"}
