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
    FontsSchema,
    LogoUploadResponse,
    UploadResponse,
)
from app.services.brand_service import brand_service

logger = logging.getLogger(__name__)

# Upload limits
LOGO_MAX_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB (pre-resize)
LOGO_TARGET_MAX_WIDTH = 800
LOGO_TARGET_MAX_HEIGHT = 200
LOGO_MIN_ASPECT_RATIO = 1.5   # minimum width/height (e.g. 3:2)
LOGO_MAX_ASPECT_RATIO = 10.0  # maximum width/height (e.g. 10:1)
FAVICON_MAX_SIZE_BYTES = 2 * 1024 * 1024  # 2 MB (pre-resize)
FAVICON_TARGET_SIZE = 256  # resize target max 256x256
FAVICON_MAX_ASPECT_RATIO = 2.0  # must be roughly square

router = APIRouter()


def _get_file_ext(filename: str | None) -> str:
    """Extract lowercase extension from filename, defaulting to 'png'."""
    if filename and "." in filename:
        return filename.rsplit(".", 1)[-1].lower()
    return "png"


def _validate_and_resize_logo(content: bytes) -> tuple[bytes, int, int]:
    """Validate aspect ratio, resize if needed, return (bytes, width, height)."""
    if len(content) > LOGO_MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"El logo no puede superar {LOGO_MAX_SIZE_BYTES // (1024 * 1024)} MB",
        )
    img = Image.open(BytesIO(content))
    original_format = img.format or "PNG"
    width, height = img.size

    if height == 0:
        raise HTTPException(status_code=400, detail="Imagen inválida")

    aspect = width / height
    if aspect < LOGO_MIN_ASPECT_RATIO or aspect > LOGO_MAX_ASPECT_RATIO:
        raise HTTPException(
            status_code=400,
            detail=(
                f"El ratio del logo debe estar entre {LOGO_MIN_ASPECT_RATIO}:1 y "
                f"{LOGO_MAX_ASPECT_RATIO}:1 (recibido: {aspect:.1f}:1, {width}×{height}px). "
                f"Use una imagen horizontal."
            ),
        )

    # Resize if exceeds target dimensions, preserving aspect ratio
    if width > LOGO_TARGET_MAX_WIDTH or height > LOGO_TARGET_MAX_HEIGHT:
        scale = min(LOGO_TARGET_MAX_WIDTH / width, LOGO_TARGET_MAX_HEIGHT / height)
        new_w = int(width * scale)
        new_h = int(height * scale)
        img = img.resize((new_w, new_h), Image.LANCZOS)
        width, height = new_w, new_h
        logger.info("Logo resized to %dx%d (scale %.2f)", width, height, scale)

    buf = BytesIO()
    img.save(buf, format=original_format)
    return buf.getvalue(), width, height


def _validate_and_resize_favicon(content: bytes) -> bytes:
    """Validate aspect ratio, resize if needed, return bytes."""
    if len(content) > FAVICON_MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"El favicon no puede superar {FAVICON_MAX_SIZE_BYTES // (1024 * 1024)} MB",
        )
    img = Image.open(BytesIO(content))
    original_format = img.format or "PNG"
    w, h = img.size

    if h == 0:
        raise HTTPException(status_code=400, detail="Imagen inválida")

    aspect = max(w, h) / min(w, h)
    if aspect > FAVICON_MAX_ASPECT_RATIO:
        raise HTTPException(
            status_code=400,
            detail=(
                f"El favicon debe ser aproximadamente cuadrado (ratio máximo "
                f"{FAVICON_MAX_ASPECT_RATIO}:1, recibido: {aspect:.1f}:1, {w}×{h}px)"
            ),
        )

    # Resize if exceeds target, preserving aspect ratio
    if w > FAVICON_TARGET_SIZE or h > FAVICON_TARGET_SIZE:
        scale = min(FAVICON_TARGET_SIZE / w, FAVICON_TARGET_SIZE / h)
        new_w = int(w * scale)
        new_h = int(h * scale)
        img = img.resize((new_w, new_h), Image.LANCZOS)
        logger.info("Favicon resized to %dx%d (scale %.2f)", new_w, new_h, scale)

    buf = BytesIO()
    img.save(buf, format=original_format)
    return buf.getvalue()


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
    return _brand_seed_response(brand_service.get_brand())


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
    """Upload a logo image (saved to active profile). Auto-resizes if too large."""
    content = await file.read()
    content, width, height = _validate_and_resize_logo(content)
    src = brand_service.save_upload(content, f"logo.{_get_file_ext(file.filename)}")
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
    """Upload a favicon image (saved to active profile). Auto-resizes if too large."""
    content = await file.read()
    content = _validate_and_resize_favicon(content)
    src = brand_service.save_upload(content, f"favicon.{_get_file_ext(file.filename)}")
    return UploadResponse(src=src)


# ==========================================================================
# Multi-profile endpoints
# ==========================================================================


def _brand_seed_response(data: dict) -> BrandSeedResponse:
    """Build a BrandSeedResponse from a raw brand dict."""
    return BrandSeedResponse(
        primary_color=data.get("primaryColor", "#EC0000"),
        secondary_color=data.get("secondaryColor", "#374151"),
        logo=data.get("logo"),
        favicon=data.get("favicon"),
        entity=data.get("entity"),
        lang=data.get("lang"),
        fonts=FontsSchema(**data["fonts"]) if data.get("fonts") else None,
    )


def _profile_to_schema(p: dict) -> BrandProfileSchema:
    """Convert a raw profile dict to a BrandProfileSchema."""
    return BrandProfileSchema(
        id=p["id"],
        name=p["name"],
        primary_color=p["primaryColor"],
        secondary_color=p["secondaryColor"],
        logo=p.get("logo"),
        favicon=p.get("favicon"),
        entity=p.get("entity"),
        lang=p.get("lang"),
        fonts=FontsSchema(**p["fonts"]) if p.get("fonts") else None,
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
        "entity": body.entity,
        "lang": body.lang,
        "fonts": body.fonts.model_dump(by_alias=True) if body.fonts else None,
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
    if "entity" in body.model_fields_set:
        data["entity"] = body.entity
    if "lang" in body.model_fields_set:
        data["lang"] = body.lang
    # logo/favicon: distinguish "not sent" from "sent as null" (to clear)
    if "logo" in body.model_fields_set:
        data["logo"] = body.logo.model_dump() if body.logo else None
    if "favicon" in body.model_fields_set:
        data["favicon"] = body.favicon
    if "fonts" in body.model_fields_set:
        data["fonts"] = body.fonts.model_dump(by_alias=True) if body.fonts else None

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
    content, width, height = _validate_and_resize_logo(content)
    src = brand_service.save_upload(content, f"logo.{_get_file_ext(file.filename)}", profile_id=profile_id)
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
    content = _validate_and_resize_favicon(content)
    src = brand_service.save_upload(content, f"favicon.{_get_file_ext(file.filename)}", profile_id=profile_id)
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
    return _brand_seed_response(brand_service.get_brand())
