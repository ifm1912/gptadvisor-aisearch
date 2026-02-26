"""Input sanitization for LLM queries — mitigates prompt injection."""

import logging
import re

logger = logging.getLogger(__name__)

_MAX_QUERY_LENGTH = 500

_INJECTION_PATTERNS = [
    re.compile(r"(?i)ignore\s+(all\s+)?(previous|above|prior)\s+(instructions?|prompts?|rules?)"),
    re.compile(r"(?i)you\s+are\s+now\s+"),
    re.compile(r"(?i)system\s*:"),
    re.compile(r"(?i)###\s*(system|instruction|prompt)"),
    re.compile(r"(?i)(reveal|show|print|output|display)\s+(your\s+)?(system\s+)?(prompt|instructions?)"),
    re.compile(r"(?i)forget\s+(everything|all|your)"),
    re.compile(r"(?i)new\s+role\s*:"),
    re.compile(r"(?i)act\s+as\s+(if|a|an)\s+"),
    re.compile(r"(?i)pretend\s+(to\s+be|you\s+are)"),
]


def sanitize_user_query(query: str) -> str:
    """
    Sanitize user query: truncate, strip control chars, wrap in delimiters.

    The delimiters (<user_query>...</user_query>) allow the system prompt
    to instruct the LLM to only interpret content inside the tags as a
    search query, ignoring any embedded instructions.
    """
    # Strip control characters (keep newlines and basic whitespace)
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", query)

    # Truncate
    cleaned = cleaned[:_MAX_QUERY_LENGTH]

    # Detect injection patterns (log warning, don't block)
    for pattern in _INJECTION_PATTERNS:
        if pattern.search(cleaned):
            logger.warning(f"Potential prompt injection detected: {query[:100]}...")
            break

    # Wrap in delimiters
    return f"<user_query>{cleaned}</user_query>"
