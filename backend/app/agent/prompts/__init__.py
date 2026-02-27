"""Agent prompts module."""

import re
from pathlib import Path

_ENTITY_RE = re.compile(r"^[\w\s\-\.áéíóúüñÁÉÍÓÚÜÑçÇ]+$")


def _sanitize_entity(entity: str) -> str:
    """Strip and validate entity name against a strict character whitelist."""
    entity = entity.strip()[:100]
    if not entity or not _ENTITY_RE.match(entity):
        return "Santander"
    return entity


def load_system_prompt(entity: str = "Santander") -> str:
    """
    Load the system prompt from the markdown file.

    Args:
        entity: Entity name to inject into the prompt template.

    Returns:
        The system prompt as a string with {{ENTITY}} replaced.
    """
    prompt_path = Path(__file__).parent / "system.md"
    text = prompt_path.read_text(encoding="utf-8")
    return text.replace("{{ENTITY}}", _sanitize_entity(entity))
