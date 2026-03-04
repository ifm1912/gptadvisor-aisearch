"""Custom logo override endpoints (admin + public registry)."""

import logging
from io import BytesIO

from fastapi import APIRouter, Form, HTTPException, UploadFile, File
from PIL import Image

from app.api.dependencies import AdminUser
from app.services.logo_service import logo_service

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "svg"}
MAX_SIZE_BYTES = 2 * 1024 * 1024  # 2 MB
TARGET_MAX_PX = 256

# Admin router (mounted under /admin)
router = APIRouter()

# Public router (no auth)
public_router = APIRouter()


def _get_ext(filename: str | None) -> str:
    if filename and "." in filename:
        return filename.rsplit(".", 1)[-1].lower()
    return "png"


def _validate_and_resize(content: bytes, ext: str) -> tuple[bytes, str]:
    """Validate size, resize to TARGET_MAX_PX, return (bytes, ext)."""
    if len(content) > MAX_SIZE_BYTES:
        raise HTTPException(400, detail=f"File exceeds {MAX_SIZE_BYTES // (1024 * 1024)} MB limit")

    if ext == "svg":
        return content, ext

    img = Image.open(BytesIO(content))
    original_format = img.format or "PNG"

    # Resize if larger than target
    if img.width > TARGET_MAX_PX or img.height > TARGET_MAX_PX:
        img.thumbnail((TARGET_MAX_PX, TARGET_MAX_PX), Image.LANCZOS)

    buf = BytesIO()
    save_format = original_format if original_format.upper() in ("PNG", "JPEG", "WEBP") else "PNG"
    img.save(buf, format=save_format)
    out_ext = {"PNG": "png", "JPEG": "jpg", "WEBP": "webp"}.get(save_format, "png")
    return buf.getvalue(), out_ext


# --------------------------------------------------------------------------
# Public endpoint
# --------------------------------------------------------------------------

@public_router.get("/logos/registry")
async def get_registry():
    """Return the logo override registry (no auth required)."""
    return logo_service.get_registry()


# --------------------------------------------------------------------------
# Admin endpoints
# --------------------------------------------------------------------------

@router.post("/logos/company")
async def upload_company_logo(
    _admin: AdminUser,
    company_name: str = Form(...),
    file: UploadFile = File(...),
):
    ext = _get_ext(file.filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, detail=f"Unsupported file type: {ext}")

    content = await file.read()
    content, ext = _validate_and_resize(content, ext)
    url = logo_service.set_company_logo(company_name, content, ext)
    return {"company_name": company_name, "url": url}


@router.post("/logos/fund")
async def upload_fund_logo(
    _admin: AdminUser,
    isin: str = Form(...),
    file: UploadFile = File(...),
):
    ext = _get_ext(file.filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, detail=f"Unsupported file type: {ext}")

    content = await file.read()
    content, ext = _validate_and_resize(content, ext)
    url = logo_service.set_fund_logo(isin, content, ext)
    return {"isin": isin, "url": url}


@router.delete("/logos/company/{key}")
async def delete_company_logo(_admin: AdminUser, key: str):
    if not logo_service.delete_company_logo(key):
        raise HTTPException(404, detail=f"No logo override for company key: {key}")
    return {"deleted": key}


@router.delete("/logos/fund/{isin}")
async def delete_fund_logo(_admin: AdminUser, isin: str):
    if not logo_service.delete_fund_logo(isin):
        raise HTTPException(404, detail=f"No logo override for ISIN: {isin}")
    return {"deleted": isin}
