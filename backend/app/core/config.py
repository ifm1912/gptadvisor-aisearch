"""Application configuration using pydantic-settings."""

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # API
    api_v1_prefix: str = Field(default="/api/v1")
    project_name: str = Field(default="GPTAdvisor AI Search")
    debug: bool = Field(default=False)

    # Database
    database_url: str = Field(
        default="postgresql+asyncpg://localhost:5432/gptadvisor",
        description="PostgreSQL connection URL (async)",
    )
    db_pool_size: int = Field(default=5)
    db_max_overflow: int = Field(default=10)

    # LLM Provider
    llm_provider: Literal["openai", "anthropic"] = Field(
        default="openai",
        description="LLM provider to use: 'openai' or 'anthropic'",
    )

    # OpenAI
    openai_api_key: str = Field(default="")
    openai_model: str = Field(default="gpt-5-mini")

    # Anthropic
    anthropic_api_key: str = Field(default="")
    anthropic_model: str = Field(default="claude-haiku-4-5-20251001")

    # Agent settings
    agent_max_iterations: int = Field(default=10)
    agent_timeout_seconds: int = Field(default=30)
    nl_search_cache_enabled: bool = Field(
        default=True,
        description="Enable in-memory cache for NL search preset queries",
    )
    nl_search_cache_ttl_seconds: int = Field(
        default=21600,
        description="TTL in seconds for NL search cached responses",
    )
    nl_search_cache_allowlist: str = Field(
        default=(
            "Quiero tener exposición a oro,"
            "Fondos tecnológicos,"
            "Inversión a corto plazo,"
            "Mejores rentabilidades YTD,"
            "Fondos con bajo TER,"
            "Renta fija europea"
        ),
        description="Comma-separated NL queries eligible for cache (typically home pills)",
    )

    # Server
    host: str = Field(default="0.0.0.0")
    port: int = Field(default=8000)
    log_level: str = Field(default="INFO")

    # CORS
    cors_origins: list[str] = Field(default=["http://localhost:3000"])

    # Rate limiting (requests per minute for /search/nl)
    rate_limit_requests: int = Field(default=10)
    rate_limit_window_seconds: int = Field(default=60)

    # Pagination
    default_page_size: int = Field(default=25)
    max_page_size: int = Field(default=100)

    # Fuzzy search
    fuzzy_threshold: float = Field(
        default=0.3,
        ge=0.0,
        le=1.0,
        description="Minimum similarity threshold for pg_trgm fuzzy search (0.0-1.0)",
    )

    # Featured Funds (Home State)
    popular_fund_ids: str = Field(
        default="",
        description="Comma-separated list of instrument IDs to show as featured funds",
    )

    # Table names (configurable for different environments)
    table_instruments: str = Field(
        default="instruments",
        description="Name of the instruments/funds table",
    )
    table_exposures: str = Field(
        default="exposures",
        description="Name of the exposures table",
    )

    # GPTAdvisor Data API
    gptadvisor_domain: str = Field(
        default="dataapi-pre.gptadvisor.com",
        description="GPTAdvisor Data API domain",
    )
    gptadvisor_entity: str = Field(
        default="",
        description="GPTAdvisor entity ID",
    )
    gptadvisor_token: str = Field(
        default="",
        description="GPTAdvisor API token",
    )
    gptadvisor_timeout: int = Field(
        default=30,
        description="GPTAdvisor API request timeout in seconds",
    )


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()
