"""Authentication endpoints — login, logout, refresh, me, change password."""

import logging

from fastapi import APIRouter, Request, Response
from fastapi.responses import JSONResponse

from app.api.dependencies import CurrentUser
from app.core.auth_database import AuthDatabaseSession
from app.core.config import settings
from app.core.exceptions import AuthenticationError
from app.core.rate_limit import limiter
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    LoginResponse,
    UserResponse,
)
from app.services.auth_service import auth_service

logger = logging.getLogger(__name__)

router = APIRouter()

_cookie_secure = not settings.debug


def _user_to_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        is_active=bool(user.is_active),
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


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
    """Clear auth cookies at current and legacy paths."""
    for path in ("/", "/api"):
        response.delete_cookie(key="access_token", path=path)
    for path in ("/", "/api", "/api/v1/auth/refresh"):
        response.delete_cookie(key="refresh_token", path=path)


@router.post(
    "/login",
    response_model=LoginResponse,
    summary="Login with username and password",
)
@limiter.limit(settings.auth_rate_limit_login)
async def login(
    request: Request,
    request_body: LoginRequest,
    db: AuthDatabaseSession,
) -> JSONResponse:
    """Authenticate user and set httpOnly cookies."""
    # CSRF protection: prevent cross-site login attacks
    if not request.headers.get("X-Requested-With"):
        raise AuthenticationError("Missing X-Requested-With header")

    user = await auth_service.authenticate(
        email=request_body.email,
        password=request_body.password,
        db=db,
    )

    access_token = auth_service.create_access_token(user)
    refresh_token = auth_service.create_refresh_token(user)

    response = JSONResponse(
        content=LoginResponse(user=_user_to_response(user)).model_dump(by_alias=True),
    )
    # Clear any legacy cookies at other paths before setting new ones
    _clear_auth_cookies(response)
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
    if not request.headers.get("X-Requested-With"):
        raise AuthenticationError("Missing X-Requested-With header")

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
@limiter.limit(settings.auth_rate_limit_login)
async def refresh(
    request: Request,
    db: AuthDatabaseSession,
) -> JSONResponse:
    """Rotate tokens: verify refresh token, issue new pair."""
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise AuthenticationError("No refresh token")

    user = await auth_service.verify_refresh_token(refresh_token, db)

    # Rotate: invalidate old refresh token before issuing new pair
    await auth_service.increment_token_version(db, user)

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
    return _user_to_response(user)


@router.put(
    "/me/password",
    summary="Change own password",
)
async def change_password(
    request_body: ChangePasswordRequest,
    user: CurrentUser,
    db: AuthDatabaseSession,
) -> dict:
    """Change the current user's password (CSRF handled by CurrentUser dependency)."""
    await auth_service.change_password(
        db=db,
        user=user,
        current_password=request_body.current_password,
        new_password=request_body.new_password,
    )
    return {"message": "Password changed successfully"}
