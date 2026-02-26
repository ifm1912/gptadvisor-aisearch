"""Translation service for fund descriptions using LLM.

Translates English fund descriptions to Spanish using Haiku (cheapest model).
Includes in-memory cache to avoid re-translating the same descriptions.
"""

import logging

from langchain.chat_models import init_chat_model

from app.core.config import settings

logger = logging.getLogger(__name__)

# Haiku model - cheapest option (~$0.25/1M input tokens)
_TRANSLATION_MODEL = "claude-haiku-4-5-20251001"

_TRANSLATION_PROMPT = (
    "Traduce el siguiente texto al español. "
    "Es la descripción de un fondo de inversión. "
    "Mantén el tono profesional y financiero. "
    "Devuelve SOLO la traducción, sin explicaciones ni comentarios.\n\n"
    "{text}"
)

# Common Spanish words for language detection heuristic
_SPANISH_MARKERS = frozenset({
    "el", "la", "los", "las", "de", "del", "en", "con", "por", "para",
    "que", "una", "este", "esta", "como", "más", "también", "sobre",
    "entre", "desde", "hasta", "pero", "sino", "inversión", "fondo",
    "objetivo", "riesgo", "rendimiento", "gestión", "cartera",
})

_MIN_SPANISH_RATIO = 0.15  # At least 15% of words must be Spanish markers


class TranslationService:
    """Translates text to Spanish with in-memory caching."""

    def __init__(self) -> None:
        self._cache: dict[str, str] = {}
        self._model = None

    def _get_model(self):
        """Lazy-init the translation model."""
        if self._model is None:
            # Always use Anthropic Haiku regardless of main LLM provider
            self._model = init_chat_model(
                model=_TRANSLATION_MODEL,
                model_provider="anthropic",
                api_key=settings.anthropic_api_key,
            )
        return self._model

    def _is_spanish(self, text: str) -> bool:
        """Heuristic: check if text is already in Spanish."""
        words = text.lower().split()
        if len(words) < 5:
            return False
        spanish_count = sum(1 for w in words if w.strip(".,;:()") in _SPANISH_MARKERS)
        return (spanish_count / len(words)) >= _MIN_SPANISH_RATIO

    async def translate_to_spanish(self, text: str, cache_key: str) -> str:
        """Translate text to Spanish, with cache and language detection.

        Args:
            text: Text to translate.
            cache_key: Cache key (typically instrument_id).

        Returns:
            Translated text, or original if already Spanish or on error.
        """
        if not text or not text.strip():
            return text

        # Check cache first
        if cache_key in self._cache:
            logger.debug(f"Translation cache hit: {cache_key}")
            return self._cache[cache_key]

        # Skip if already in Spanish
        if self._is_spanish(text):
            logger.debug(f"Text already in Spanish: {cache_key}")
            self._cache[cache_key] = text
            return text

        # Translate with LLM
        try:
            model = self._get_model()
            prompt = _TRANSLATION_PROMPT.format(text=text)
            response = await model.ainvoke(prompt)
            translated = response.content.strip()

            if translated:
                self._cache[cache_key] = translated
                logger.info(f"Translated description for {cache_key} ({len(text)} -> {len(translated)} chars)")
                return translated

            # Empty response fallback
            return text

        except Exception as e:
            logger.warning(f"Translation failed for {cache_key}: {e}")
            return text


# Singleton instance
translation_service = TranslationService()
