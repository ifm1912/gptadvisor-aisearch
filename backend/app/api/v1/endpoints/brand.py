"""Brand management endpoints (admin + public)."""

import logging
from io import BytesIO

from fastapi import APIRouter, HTTPException, UploadFile, File
from PIL import Image

from app.api.dependencies import AdminUser
from app.schemas.brand import (
    BrandSeedSchema,
    BrandSeedResponse,
    BrandProfileSchema,
    BrandProfileCreateSchema,
    BrandProfileUpdateSchema,
    BrandProfileListResponse,
    LogoUploadResponse,
    UploadResponse,
)
from app.services.brand_service import brand_service

logger = logging.getLogger(__name__)

# Upload limits
LOGO_MAX_SIZE_BYTES = 2 * 1024 * 1024  # 2 MB
LOGO_MAX_WIDTH = 800
LOGO_MAX_HEIGHT = 200
FAVICON_MAX_SIZE_BYTES = 512 * 1024  # 512 KB
FAVICON_MAX_SIZE = 256  # max 256x256

router = APIRouter()


def _validate_logo(content: bytes) -> tuple[Image.Image, int, int]:
    """Validate and return (img, width, height). Raises HTTPException on error."""
    if len(content) > LOGO_MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"El logo no puede superar {LOGO_MAX_SIZE_BYTES // (1024 * 1024)} MB",
        )
    img = Image.open(BytesIO(content))
    width, height = img.size
    if width > LOGO_MAX_WIDTH or height > LOGO_MAX_HEIGHT:
        raise HTTPException(
            status_code=400,
            detail=f"Dimensiones máximas del logo: {LOGO_MAX_WIDTH}×{LOGO_MAX_HEIGHT}px (recibido: {width}×{height}px)",
        )
    return img, width, height


def _validate_favicon(content: bytes) -> None:
    """Validate favicon. Raises HTTPException on error."""
    if len(content) > FAVICON_MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"El favicon no puede superar {FAVICON_MAX_SIZE_BYTES // 1024} KB",
        )
    img = Image.open(BytesIO(content))
    w, h = img.size
    if w > FAVICON_MAX_SIZE or h > FAVICON_MAX_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"Dimensiones máximas del favicon: {FAVICON_MAX_SIZE}×{FAVICON_MAX_SIZE}px (recibido: {w}×{h}px)",
        )


# ==========================================================================
# Backward-compatible endpoints (operate on active profile)
# ==========================================================================


@router.get(
    "/brand",
    response_model=BrandSeedResponse,
    summary="Get current brand config",
)
async def get_brand(admin: AdminUser) -> BrandSeedResponse:
    """Return the current brand seed (active profile)."""
    data = brand_service.get_brand()
    return BrandSeedResponse(
        primary_color=data.get("primaryColor", "#EC0000"),
        secondary_color=data.get("secondaryColor", "#374151"),
        logo=data.get("logo"),
        favicon=data.get("favicon"),
    )


@router.post(
    "/brand",
    response_model=BrandSeedResponse,
    summary="Save brand config",
)
async def save_brand(
    body: BrandSeedSchema,
    admin: AdminUser,
) -> BrandSeedResponse:
    """Persist brand seed into the active profile (compat)."""
    data: dict = {
        "primaryColor": body.primary_color,
        "secondaryColor": body.secondary_color,
    }
    if body.logo:
        data["logo"] = body.logo.model_dump()
    if body.favicon:
        data["favicon"] = body.favicon

    saved = brand_service.save_brand(data)
    return BrandSeedResponse(
        primary_color=saved["primaryColor"],
        secondary_color=saved["secondaryColor"],
        logo=saved.get("logo"),
        favicon=saved.get("favicon"),
    )


@router.post(
    "/brand/upload-logo",
    response_model=LogoUploadResponse,
    summary="Upload brand logo",
)
async def upload_logo(
    admin: AdminUser,
    file: UploadFile = File(...),
) -> LogoUploadResponse:
    """Upload a logo image (saved to active profile)."""
    content = await file.read()
    _, width, height = _validate_logo(content)
    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else "png"
    src = brand_service.save_upload(content, f"logo.{ext}")
    return LogoUploadResponse(src=src, width=width, height=height)


@router.post(
    "/brand/upload-favicon",
    response_model=UploadResponse,
    summary="Upload brand favicon",
)
async def upload_favicon(
    admin: AdminUser,
    file: UploadFile = File(...),
) -> UploadResponse:
    """Upload a favicon image (saved to active profile)."""
    content = await file.read()
    _validate_favicon(content)
    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else "png"
    src = brand_service.save_upload(content, f"favicon.{ext}")
    return UploadResponse(src=src)


# ==========================================================================
# Multi-profile endpoints
# ==========================================================================


def _profile_to_schema(p: dict) -> BrandProfileSchema:
    """Convert a raw profile dict to a BrandProfileSchema."""
    return BrandProfileSchema(
        id=p["id"],
        name=p["name"],
        primary_color=p["primaryColor"],
        secondary_color=p["secondaryColor"],
        logo=p.get("logo"),
        favicon=p.get("favicon"),
        created_at=p["createdAt"],
        updated_at=p["updatedAt"],
    )


@router.get(
    "/brand/profiles",
    response_model=BrandProfileListResponse,
    summary="List all brand profiles",
)
async def list_profiles(admin: AdminUser) -> BrandProfileListResponse:
    result = brand_service.list_profiles()
    return BrandProfileListResponse(
        active_profile_id=result["activeProfileId"],
        profiles=[_profile_to_schema(p) for p in result["profiles"]],
    )


@router.post(
    "/brand/profiles",
    response_model=BrandProfileSchema,
    status_code=201,
    summary="Create a new brand profile",
)
async def create_profile(
    body: BrandProfileCreateSchema,
    admin: AdminUser,
) -> BrandProfileSchema:
    profile = brand_service.create_profile({
        "name": body.name,
        "primaryColor": body.primary_color,
        "secondaryColor": body.secondary_color,
    })
    return _profile_to_schema(profile)


@router.get(
    "/brand/profiles/{profile_id}",
    response_model=BrandProfileSchema,
    summary="Get a specific brand profile",
)
async def get_profile(profile_id: str, admin: AdminUser) -> BrandProfileSchema:
    profile = brand_service.get_profile(profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return _profile_to_schema(profile)


@router.put(
    "/brand/profiles/{profile_id}",
    response_model=BrandProfileSchema,
    summary="Update a brand profile",
)
async def update_profile(
    profile_id: str,
    body: BrandProfileUpdateSchema,
    admin: AdminUser,
) -> BrandProfileSchema:
    data: dict = {}
    if body.name is not None:
        data["name"] = body.name
    if body.primary_color is not None:
        data["primaryColor"] = body.primary_color
    if body.secondary_color is not None:
        data["secondaryColor"] = body.secondary_color
    if body.logo is not None:
        data["logo"] = body.logo.model_dump()
    if body.favicon is not None:
        data["favicon"] = body.favicon

    profile = brand_service.update_profile(profile_id, data)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return _profile_to_schema(profile)


@router.delete(
    "/brand/profiles/{profile_id}",
    status_code=204,
    summary="Delete a brand profile",
)
async def delete_profile(profile_id: str, admin: AdminUser) -> None:
    try:
        deleted = brand_service.delete_profile(profile_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    if not deleted:
        raise HTTPException(status_code=404, detail="Profile not found")


@router.post(
    "/brand/profiles/{profile_id}/activate",
    response_model=BrandProfileSchema,
    summary="Activate a brand profile",
)
async def activate_profile(profile_id: str, admin: AdminUser) -> BrandProfileSchema:
    profile = brand_service.set_active(profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return _profile_to_schema(profile)


@router.post(
    "/brand/profiles/{profile_id}/upload-logo",
    response_model=LogoUploadResponse,
    summary="Upload logo for a specific profile",
)
async def upload_profile_logo(
    profile_id: str,
    admin: AdminUser,
    file: UploadFile = File(...),
) -> LogoUploadResponse:
    if not brand_service.get_profile(profile_id):
        raise HTTPException(status_code=404, detail="Profile not found")
    content = await file.read()
    _, width, height = _validate_logo(content)
    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else "png"
    src = brand_service.save_upload(content, f"logo.{ext}", profile_id=profile_id)
    return LogoUploadResponse(src=src, width=width, height=height)


@router.post(
    "/brand/profiles/{profile_id}/upload-favicon",
    response_model=UploadResponse,
    summary="Upload favicon for a specific profile",
)
async def upload_profile_favicon(
    profile_id: str,
    admin: AdminUser,
    file: UploadFile = File(...),
) -> UploadResponse:
    if not brand_service.get_profile(profile_id):
        raise HTTPException(status_code=404, detail="Profile not found")
    content = await file.read()
    _validate_favicon(content)
    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else "png"
    src = brand_service.save_upload(content, f"favicon.{ext}", profile_id=profile_id)
    return UploadResponse(src=src)


# ==========================================================================
# Public endpoint (no auth required)
# ==========================================================================

public_router = APIRouter()


@public_router.get(
    "/brand/active",
    response_model=BrandSeedResponse,
    summary="Get active brand config (public)",
)
async def get_active_brand() -> BrandSeedResponse:
    """Return the active brand seed. No auth required — brand theming is public."""
    data = brand_service.get_brand()
    return BrandSeedResponse(
        primary_color=data.get("primaryColor", "#EC0000"),
        secondary_color=data.get("secondaryColor", "#374151"),
        logo=data.get("logo"),
        favicon=data.get("favicon"),
    )
