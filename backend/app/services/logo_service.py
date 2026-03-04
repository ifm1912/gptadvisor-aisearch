"""Logo override service — custom logos for management companies and funds."""

import json
import logging
import re
import unicodedata
from pathlib import Path

logger = logging.getLogger(__name__)

_BACKEND_ROOT = Path(__file__).resolve().parent.parent.parent
DATA_DIR = _BACKEND_ROOT / "data"
LOGOS_JSON = DATA_DIR / "logos.json"
UPLOADS_DIR = _BACKEND_ROOT / "static" / "uploads" / "logos"

_LEGAL_SUFFIXES = re.compile(
    r"\b(S\.?A\.?U?\.?|A\.?G\.?|Ltd\.?|LLC|Inc\.?|S\.?L\.?|GmbH|plc|N\.?V\.?"
    r"|S\.?p\.?A\.?|SGIIC|SGR|KAG|SICAV|S\.?C\.?A\.?|SE|Oy|AB|AS|d\.o\.o\.?)\b",
    re.IGNORECASE,
)

# Canonical overrides: if the lowercase name contains the keyword, use that key.
_CANONICAL_OVERRIDES: list[tuple[str, str]] = [
    ("santander", "santander"),
    ("blackrock", "blackrock"),
    ("fidelity", "fidelity"),
    ("fil distributors", "fidelity"),
]


def normalize_company_key(name: str) -> str:
    """Normalize a management company name into a stable lookup key."""
    lower = name.lower()
    for keyword, canonical in _CANONICAL_OVERRIDES:
        if keyword in lower:
            return canonical

    key = lower.strip()
    key = unicodedata.normalize("NFD", key)
    key = "".join(c for c in key if unicodedata.category(c) != "Mn")
    key = _LEGAL_SUFFIXES.sub("", key)
    key = re.sub(r"[^a-z0-9 ]", "", key)
    key = "-".join(key.split())
    return key


class LogoService:
    """Singleton service for managing custom logo overrides."""

    def _load(self) -> dict:
        if LOGOS_JSON.exists():
            try:
                return json.loads(LOGOS_JSON.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError) as e:
                logger.warning("Failed to read logos.json: %s", e)
        return {"companies": {}, "funds": {}}

    def _save(self, data: dict) -> None:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        LOGOS_JSON.write_text(
            json.dumps(data, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )

    def get_registry(self) -> dict:
        """Return the full registry for the frontend."""
        return self._load()

    def set_company_logo(self, company_name: str, content: bytes, ext: str) -> str:
        """Save a company logo override. Returns the static URL."""
        key = normalize_company_key(company_name)
        if not key:
            raise ValueError(f"Invalid company name: {company_name}")

        dest_dir = UPLOADS_DIR / "companies"
        dest_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{key}.{ext}"
        (dest_dir / filename).write_bytes(content)

        url = f"/static/uploads/logos/companies/{filename}"
        registry = self._load()
        registry["companies"][key] = url
        self._save(registry)
        logger.info("Set company logo: %s → %s", key, url)
        return url

    def set_fund_logo(self, isin: str, content: bytes, ext: str) -> str:
        """Save a fund logo override. Returns the static URL."""
        isin = isin.strip().upper()
        if not isin:
            raise ValueError("ISIN is required")

        dest_dir = UPLOADS_DIR / "funds"
        dest_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{isin}.{ext}"
        (dest_dir / filename).write_bytes(content)

        url = f"/static/uploads/logos/funds/{filename}"
        registry = self._load()
        registry["funds"][isin] = url
        self._save(registry)
        logger.info("Set fund logo: %s → %s", isin, url)
        return url

    def delete_company_logo(self, key: str) -> bool:
        """Delete a company logo override. Returns True if it existed."""
        registry = self._load()
        if key not in registry["companies"]:
            return False

        # Remove file
        url = registry["companies"][key]
        file_path = _BACKEND_ROOT / url.lstrip("/")
        if file_path.exists():
            file_path.unlink()

        del registry["companies"][key]
        self._save(registry)
        logger.info("Deleted company logo: %s", key)
        return True

    def delete_fund_logo(self, isin: str) -> bool:
        """Delete a fund logo override. Returns True if it existed."""
        isin = isin.strip().upper()
        registry = self._load()
        if isin not in registry["funds"]:
            return False

        # Remove file
        url = registry["funds"][isin]
        file_path = _BACKEND_ROOT / url.lstrip("/")
        if file_path.exists():
            file_path.unlink()

        del registry["funds"][isin]
        self._save(registry)
        logger.info("Deleted fund logo: %s", isin)
        return True


logo_service = LogoService()
