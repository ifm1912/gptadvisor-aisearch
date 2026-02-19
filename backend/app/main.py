"""FastAPI application entry point."""

import logging
from contextlib import asynccontextmanager

from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi.errors import RateLimitExceeded

from app.api.v1.router import api_router
from app.core.auth_database import init_auth_db
from app.core.config import settings
from app.core.exceptions import AppException, RateLimitExceededError
from app.core.rate_limit import limiter

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper()),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    force=True,  # Override any existing configuration from uvicorn
)

# Silence noisy loggers even in debug mode
logging.getLogger("httpcore.http11").setLevel(logging.WARNING)
logging.getLogger("sqlalchemy.engine.Engine").setLevel(logging.WARNING)
logging.getLogger("openai._base_client").setLevel(logging.WARNING)
logging.getLogger("httpx").setLevel(logging.WARNING)

logger = logging.getLogger(__name__)

from app.services.gptadvisor_api_service import gptadvisor_api_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    logger.info("Starting GPTAdvisor AI Search API...")
    logger.info(f"Debug mode: {settings.debug}")

    # Initialize auth database
    await init_auth_db()

    # Startup security checks
    if settings.jwt_secret_key == "CHANGE-ME-IN-PRODUCTION-USE-A-256-BIT-SECRET":
        if not settings.debug:
            raise RuntimeError(
                "JWT_SECRET_KEY is using the default value. "
                "Set a secure 256-bit secret via the JWT_SECRET_KEY env var before running in production."
            )
        logger.warning("JWT_SECRET_KEY is using the default value! Change it in production!")
    if settings.debug:
        logger.warning("DEBUG mode is enabled. Disable in production!")

    await gptadvisor_api_service.start()
    yield
    # Shutdown
    logger.info("Shutting down...")
    await gptadvisor_api_service.close()


def create_application() -> FastAPI:
    """Application factory."""
    application = FastAPI(
        title=settings.project_name,
        description="Natural language search for investment funds",
        version="0.1.0",
        openapi_url=f"{settings.api_v1_prefix}/openapi.json" if settings.debug else None,
        docs_url=f"{settings.api_v1_prefix}/docs" if settings.debug else None,
        redoc_url=f"{settings.api_v1_prefix}/redoc" if settings.debug else None,
        lifespan=lifespan,
    )

    # CORS middleware
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-Requested-With"],
    )

    # Rate limiter
    application.state.limiter = limiter

    # Include API router
    application.include_router(api_router, prefix=settings.api_v1_prefix)

    # Serve uploaded brand assets
    static_dir = Path(__file__).resolve().parent.parent / "static"
    static_dir.mkdir(parents=True, exist_ok=True)
    application.mount("/static", StaticFiles(directory=str(static_dir)), name="static")

    return application


app = create_application()


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """Map slowapi RateLimitExceeded to our standard error format."""
    error = RateLimitExceededError(retry_after=60)
    return JSONResponse(
        status_code=error.status_code,
        content=error.to_dict(),
    )


# ============================================================================
# Exception Handlers
# ============================================================================


@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    """Handle custom application exceptions."""
    logger.warning(f"AppException: {exc.code} - {exc.message}")
    return JSONResponse(
        status_code=exc.status_code,
        content=exc.to_dict(),
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle unexpected exceptions."""
    logger.exception(f"Unexpected error: {exc}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "An unexpected error occurred",
                "details": {"type": type(exc).__name__} if settings.debug else None,
            }
        },
    )


# ============================================================================
# Root Endpoints
# ============================================================================


@app.get("/health", tags=["health"])
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "0.1.0"}


@app.get("/", tags=["root"])
async def root():
    """Root endpoint with API info."""
    return {
        "name": settings.project_name,
        "version": "0.1.0",
        "docs": f"{settings.api_v1_prefix}/docs",
        "health": "/health",
    }


# ============================================================================
# Run with uvicorn
# ============================================================================

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level=settings.log_level.lower(),
    )
