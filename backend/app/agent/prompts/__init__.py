"""Agent prompts module."""

import re
from pathlib import Path

from .language_instructions import LANGUAGE_INSTRUCTIONS

_ENTITY_RE = re.compile(r"^[\w\s\-\.áéíóúüñÁÉÍÓÚÜÑçÇ]+$")


def _sanitize_entity(entity: str) -> str:
    """Strip and validate entity name against a strict character whitelist."""
    entity = entity.strip()[:100]
    if not entity or not _ENTITY_RE.match(entity):
        return "Santander"
    return entity


def load_system_prompt(entity: str = "Santander", lang: str = "es") -> str:
    """
    Load the system prompt from the markdown file.

    Args:
        entity: Entity name to inject into the prompt template.
        lang: Language code ('es' or 'en') for language-specific instructions.

    Returns:
        The system prompt with {{ENTITY}} and {{LANGUAGE_INSTRUCTIONS}} replaced.
    """
    prompt_path = Path(__file__).parent / "system.md"
    text = prompt_path.read_text(encoding="utf-8")
    text = text.replace("{{ENTITY}}", _sanitize_entity(entity))
    lang_block = LANGUAGE_INSTRUCTIONS.get(lang, LANGUAGE_INSTRUCTIONS["es"])
    text = text.replace("{{LANGUAGE_INSTRUCTIONS}}", lang_block)
    return text
