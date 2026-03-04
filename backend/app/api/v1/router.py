"""API v1 router - aggregates all v1 endpoints."""

from fastapi import APIRouter

from app.api.v1.endpoints import admin, auth, brand, filters, focus_list, funds, logos, product, schema, search
from app.api.v1.endpoints.brand import public_router as brand_public_router
from app.api.v1.endpoints.logos import public_router as logos_public_router

api_router = APIRouter()

# Auth endpoints (login, logout, refresh, me)
api_router.include_router(
    auth.router,
    prefix="/auth",
    tags=["auth"],
)

# Admin endpoints (user CRUD)
api_router.include_router(
    admin.router,
    prefix="/admin",
    tags=["admin"],
)

# Brand management endpoints (admin only)
api_router.include_router(
    brand.router,
    prefix="/admin",
    tags=["admin"],
)

# Focus list management endpoints (admin only)
api_router.include_router(
    focus_list.router,
    prefix="/admin",
    tags=["admin"],
)

# Logo override endpoints (admin only)
api_router.include_router(
    logos.router,
    prefix="/admin",
    tags=["admin"],
)

# Public brand endpoint (no auth)
api_router.include_router(
    brand_public_router,
    tags=["brand"],
)

# Public logos registry (no auth)
api_router.include_router(
    logos_public_router,
    tags=["logos"],
)

# Include endpoint routers
api_router.include_router(
    search.router,
    prefix="/search",
    tags=["search"],
)

api_router.include_router(
    filters.router,
    prefix="/filters",
    tags=["filters"],
)

api_router.include_router(
    schema.router,
    prefix="/schema",
    tags=["schema"],
)

api_router.include_router(
    funds.router,
    prefix="/funds",
    tags=["funds"],
)

api_router.include_router(
    product.router,
    prefix="/product",
    tags=["product"],
)
