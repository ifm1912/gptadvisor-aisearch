"""Brand persistence service — multi-profile store backed by brands.json."""

import json
import logging
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
BRANDS_JSON = DATA_DIR / "brands.json"
OLD_BRAND_JSON = DATA_DIR / "brand.json"
UPLOADS_DIR = Path(__file__).resolve().parent.parent.parent / "static" / "uploads" / "brand"

# Default brand seed (Santander)
DEFAULT_BRAND = {
    "primaryColor": "#EC0000",
    "secondaryColor": "#374151",
    "logo": {"src": "/img/gptadvisor-logo.png", "width": 200, "height": 47},
    "favicon": "/img/gptadvisor-icon.png",
}


def _slugify(name: str) -> str:
    """Convert a profile name to a URL-safe slug."""
    slug = name.lower().strip()
    slug = re.sub(r"[^a-z0-9]+", "-", slug)
    slug = slug.strip("-")
    return slug or "profile"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class BrandService:
    """Multi-profile brand persistence service."""

    # ------------------------------------------------------------------
    # Store I/O
    # ------------------------------------------------------------------

    def _load_store(self) -> dict:
        """Load the multi-profile store, migrating from legacy if needed."""
        if BRANDS_JSON.exists():
            try:
                return json.loads(BRANDS_JSON.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError) as e:
                logger.warning("Failed to read brands.json: %s", e)

        # Migration: wrap legacy brand.json into new format
        legacy_data = dict(DEFAULT_BRAND)
        if OLD_BRAND_JSON.exists():
            try:
                legacy_data = json.loads(OLD_BRAND_JSON.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError) as e:
                logger.warning("Failed to read legacy brand.json: %s", e)

        now = _now_iso()
        store = {
            "activeProfileId": "default",
            "profiles": {
                "default": {
                    "id": "default",
                    "name": "Default",
                    "primaryColor": legacy_data.get("primaryColor", "#EC0000"),
                    "secondaryColor": legacy_data.get("secondaryColor", "#374151"),
                    "logo": legacy_data.get("logo"),
                    "favicon": legacy_data.get("favicon"),
                    "createdAt": now,
                    "updatedAt": now,
                },
            },
        }

        # Persist the migrated store
        self._save_store(store)

        # Rename legacy file
        if OLD_BRAND_JSON.exists():
            try:
                OLD_BRAND_JSON.rename(OLD_BRAND_JSON.with_suffix(".json.bak"))
                logger.info("Renamed brand.json → brand.json.bak")
            except OSError as e:
                logger.warning("Could not rename brand.json: %s", e)

        return store

    def _save_store(self, store: dict) -> None:
        """Persist the store to brands.json."""
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        BRANDS_JSON.write_text(
            json.dumps(store, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )

    # ------------------------------------------------------------------
    # Profile CRUD
    # ------------------------------------------------------------------

    def list_profiles(self) -> dict:
        """Return {activeProfileId, profiles: [...]} (profiles as list)."""
        store = self._load_store()
        profiles = list(store["profiles"].values())
        return {
            "activeProfileId": store["activeProfileId"],
            "profiles": profiles,
        }

    def get_profile(self, profile_id: str) -> dict | None:
        """Return a single profile dict or None."""
        store = self._load_store()
        return store["profiles"].get(profile_id)

    def get_active_profile(self) -> dict:
        """Return the currently active profile."""
        store = self._load_store()
        active_id = store["activeProfileId"]
        profile = store["profiles"].get(active_id)
        if not profile:
            # Fallback to first available
            profile = next(iter(store["profiles"].values()))
        return profile

    def create_profile(self, data: dict) -> dict:
        """Create a new profile. Returns the created profile dict."""
        store = self._load_store()
        base_slug = _slugify(data["name"])
        slug = base_slug
        counter = 1
        while slug in store["profiles"]:
            counter += 1
            slug = f"{base_slug}-{counter}"

        now = _now_iso()
        profile = {
            "id": slug,
            "name": data["name"],
            "primaryColor": data["primaryColor"],
            "secondaryColor": data["secondaryColor"],
            "logo": data.get("logo"),
            "favicon": data.get("favicon"),
            "entity": data.get("entity"),
            "lang": data.get("lang"),
            "fonts": data.get("fonts"),
            "createdAt": now,
            "updatedAt": now,
        }
        store["profiles"][slug] = profile
        self._save_store(store)
        logger.info("Created brand profile: %s (%s)", slug, data["name"])
        return profile

    def update_profile(self, profile_id: str, data: dict) -> dict | None:
        """Update fields on a profile. Returns updated profile or None."""
        store = self._load_store()
        profile = store["profiles"].get(profile_id)
        if not profile:
            return None

        for key in ("name", "primaryColor", "secondaryColor"):
            if key in data and data[key] is not None:
                profile[key] = data[key]
        # entity, logo, favicon, and lang can be explicitly set to None (to clear them)
        for key in ("entity", "logo", "favicon", "lang", "fonts"):
            if key in data:
                profile[key] = data[key]

        profile["updatedAt"] = _now_iso()
        store["profiles"][profile_id] = profile
        self._save_store(store)
        logger.info("Updated brand profile: %s", profile_id)
        return profile

    def delete_profile(self, profile_id: str) -> bool:
        """Delete a profile. Returns False if it's the active one."""
        store = self._load_store()
        if profile_id not in store["profiles"]:
            return False
        if store["activeProfileId"] == profile_id:
            raise ValueError("Cannot delete the active profile")
        del store["profiles"][profile_id]
        self._save_store(store)

        # Clean up uploads for this profile
        profile_uploads = UPLOADS_DIR / profile_id
        if profile_uploads.exists():
            shutil.rmtree(profile_uploads, ignore_errors=True)

        logger.info("Deleted brand profile: %s", profile_id)
        return True

    def set_active(self, profile_id: str) -> dict | None:
        """Set a profile as active. Returns the profile or None."""
        store = self._load_store()
        if profile_id not in store["profiles"]:
            return None
        store["activeProfileId"] = profile_id
        self._save_store(store)
        logger.info("Activated brand profile: %s", profile_id)
        return store["profiles"][profile_id]

    # ------------------------------------------------------------------
    # Backward-compatible methods (operate on active profile)
    # ------------------------------------------------------------------

    def get_brand(self) -> dict:
        """Read the active profile as a flat brand dict (compat)."""
        profile = self.get_active_profile()
        return {
            "primaryColor": profile["primaryColor"],
            "secondaryColor": profile["secondaryColor"],
            "logo": profile.get("logo"),
            "favicon": profile.get("favicon"),
            "entity": profile.get("entity"),
            "lang": profile.get("lang"),
            "fonts": profile.get("fonts"),
        }

    def save_brand(self, data: dict) -> dict:
        """Save data into the active profile (compat)."""
        store = self._load_store()
        active_id = store["activeProfileId"]
        self.update_profile(active_id, data)
        return data

    # ------------------------------------------------------------------
    # File uploads
    # ------------------------------------------------------------------

    def save_upload(self, content: bytes, filename: str, profile_id: str | None = None) -> str:
        """Save an uploaded file. If profile_id given, isolate by profile."""
        if profile_id:
            dest_dir = UPLOADS_DIR / profile_id
        else:
            dest_dir = UPLOADS_DIR
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest = dest_dir / filename
        dest.write_bytes(content)
        logger.info("Brand upload saved: %s", dest)
        if profile_id:
            return f"/static/uploads/brand/{profile_id}/{filename}"
        return f"/static/uploads/brand/{filename}"


brand_service = BrandService()
