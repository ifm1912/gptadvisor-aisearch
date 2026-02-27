"""Agent prompts module."""

from pathlib import Path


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
    return text.replace("{{ENTITY}}", entity)
