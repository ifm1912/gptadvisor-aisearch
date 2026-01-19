"""API v1 router - aggregates all v1 endpoints."""

from fastapi import APIRouter

from app.api.v1.endpoints import filters, funds, product, schema, search

api_router = APIRouter()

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
