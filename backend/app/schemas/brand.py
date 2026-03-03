"""Brand management schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class LogoSchema(BaseModel):
    src: str
    width: int = 144
    height: int = 32


class FontsSchema(BaseModel):
    display: list[str]
    body: list[str]
    google_fonts_url: str = Field(alias="googleFontsUrl")

    model_config = {"populate_by_name": True}


class BrandSeedSchema(BaseModel):
    """Matches the frontend BrandSeed type (minus id/name which are derived)."""

    primary_color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$", alias="primaryColor")
    secondary_color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$", alias="secondaryColor")
    logo: LogoSchema | None = None
    favicon: str | None = None

    model_config = {"populate_by_name": True}


class BrandSeedResponse(BaseModel):
    """Brand seed as returned to the frontend."""

    primary_color: str = Field(serialization_alias="primaryColor")
    secondary_color: str = Field(serialization_alias="secondaryColor")
    logo: LogoSchema | None = None
    favicon: str | None = None
    entity: str | None = None
    lang: str | None = None
    fonts: FontsSchema | None = None

    model_config = {"populate_by_name": True}


class UploadResponse(BaseModel):
    src: str


class LogoUploadResponse(BaseModel):
    src: str
    width: int
    height: int


# ---------------------------------------------------------------------------
# Multi-profile schemas
# ---------------------------------------------------------------------------


class BrandProfileSchema(BaseModel):
    """Full brand profile as stored and returned."""

    id: str
    name: str
    primary_color: str = Field(serialization_alias="primaryColor")
    secondary_color: str = Field(serialization_alias="secondaryColor")
    logo: LogoSchema | None = None
    favicon: str | None = None
    entity: str | None = None
    lang: str | None = None
    fonts: FontsSchema | None = None
    created_at: datetime = Field(serialization_alias="createdAt")
    updated_at: datetime = Field(serialization_alias="updatedAt")

    model_config = {"populate_by_name": True}


class BrandProfileCreateSchema(BaseModel):
    """Create a new brand profile."""

    name: str = Field(..., min_length=1, max_length=100)
    primary_color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$", alias="primaryColor")
    secondary_color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$", alias="secondaryColor")
    entity: str | None = Field(None, min_length=1, max_length=100, pattern=r"^[\w\s\-\.áéíóúüñÁÉÍÓÚÜÑçÇ]+$")
    lang: str | None = Field(None, pattern=r"^(es|en)$")
    fonts: FontsSchema | None = None

    model_config = {"populate_by_name": True}


class BrandProfileUpdateSchema(BaseModel):
    """Update an existing brand profile (all fields optional)."""

    name: str | None = Field(None, min_length=1, max_length=100)
    primary_color: str | None = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$", alias="primaryColor")
    secondary_color: str | None = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$", alias="secondaryColor")
    logo: LogoSchema | None = None
    favicon: str | None = None
    entity: str | None = Field(None, min_length=1, max_length=100, pattern=r"^[\w\s\-\.áéíóúüñÁÉÍÓÚÜÑçÇ]+$")
    lang: str | None = Field(None, pattern=r"^(es|en)$")
    fonts: FontsSchema | None = None

    model_config = {"populate_by_name": True}


class BrandProfileListResponse(BaseModel):
    """List of all profiles with active indicator."""

    active_profile_id: str = Field(serialization_alias="activeProfileId")
    profiles: list[BrandProfileSchema]

    model_config = {"populate_by_name": True}
