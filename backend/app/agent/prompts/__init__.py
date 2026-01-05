"""Agent prompts module."""

from pathlib import Path


def load_system_prompt() -> str:
    """
    Load the system prompt from the markdown file.

    Returns:
        The system prompt as a string.
    """
    prompt_path = Path(__file__).parent / "system.md"
    return prompt_path.read_text(encoding="utf-8")
