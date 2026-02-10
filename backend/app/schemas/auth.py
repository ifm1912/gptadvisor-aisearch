"""Pydantic schemas for authentication."""

import re
import unicodedata
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel


def _validate_password_complexity(password: str) -> str:
    """Require at least 1 uppercase, 1 lowercase, and 1 digit."""
    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must contain at least one uppercase letter")
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must contain at least one lowercase letter")
    if not re.search(r"[0-9]", password):
        raise ValueError("Password must contain at least one digit")
    return password


class LoginRequest(BaseModel):
    """Login request body."""
    email: str = Field(..., min_length=1, max_length=255)
    password: str = Field(..., min_length=1, max_length=64)


class LoginResponse(BaseModel):
    """Login response (user info, tokens are in cookies)."""
    user: "UserResponse"
    message: str = "Login successful"

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class UserResponse(BaseModel):
    """Public user representation."""
    id: int
    username: str
    email: str
    role: str
    is_active: bool
    created_at: str
    updated_at: str

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
        serialize_by_alias=True,
    )


class UserCreateRequest(BaseModel):
    """Create user request (admin only)."""
    username: str = Field(..., min_length=2, max_length=50, pattern=r"^[a-zA-Z0-9_-]+$")
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=8, max_length=64)
    role: str = Field(default="viewer", pattern=r"^(admin|viewer)$")

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = unicodedata.normalize("NFKC", v)
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email format")
        return v.lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        return _validate_password_complexity(v)


class UserUpdateRequest(BaseModel):
    """Update user request (admin only)."""
    email: str | None = Field(default=None, min_length=5, max_length=255)
    role: str | None = Field(default=None, pattern=r"^(admin|viewer)$")
    is_active: bool | None = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str | None) -> str | None:
        if v is not None:
            v = unicodedata.normalize("NFKC", v)
            if "@" not in v or "." not in v.split("@")[-1]:
                raise ValueError("Invalid email format")
            return v.lower()
        return v


class ChangePasswordRequest(BaseModel):
    """Change own password request."""
    current_password: str = Field(..., min_length=1, max_length=64)
    new_password: str = Field(..., min_length=8, max_length=64)

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        return _validate_password_complexity(v)


class AdminResetPasswordRequest(BaseModel):
    """Admin reset password for another user."""
    new_password: str = Field(..., min_length=8, max_length=64)

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        return _validate_password_complexity(v)
