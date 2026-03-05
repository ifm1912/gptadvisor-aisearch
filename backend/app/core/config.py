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
            # Spanish home suggestions
            "Quiero tener exposición a oro,"
            "Fondos que inviertan en IA,"
            "Inversión a corto plazo,"
            "Mejores rentabilidades YTD,"
            "Renta fija europea,"
            # English home suggestions
            "I want exposure to gold,"
            "Funds investing in AI,"
            "Short-term investment,"
            "Best YTD returns,"
            "European fixed income"
        ),
        description="Comma-separated NL queries eligible for cache (typically home pills)",
    )

    # Auth / JWT
    jwt_secret_key: str = Field(
        default="CHANGE-ME-IN-PRODUCTION-USE-A-256-BIT-SECRET",
        description="Secret key for JWT signing (min 256-bit recommended)",
    )
    jwt_access_token_expire_minutes: int = Field(default=15)
    jwt_refresh_token_expire_days: int = Field(default=7)
    jwt_algorithm: str = Field(default="HS256")
    auth_database_path: str = Field(
        default="data/auth.db",
        description="Path to SQLite auth database file",
    )
    auth_rate_limit_login: str = Field(default="5/minute")
    auth_lockout_threshold: int = Field(
        default=10,
        description="Failed login attempts before account lockout",
    )
    auth_lockout_duration_minutes: int = Field(default=15)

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
    table_focus_lists: str = Field(
        default="gpt_reporting.instrument_focus_list",
        description="Name of the focus lists table",
    )
    focus_list_entity_id: str = Field(
        default="e4d2ba4f23d7ab360c218be4",
        description="Entity ID filter for focus list queries",
    )
    refresh_instruments_function: str = Field(
        default="gpt_reporting.refresh_instruments_view",
        description="SQL function to refresh materialized instruments view",
    )

    # FundInfo document URLs
    fund_info_base_url: str = Field(
        default="https://api.fundinfo.com",
        description="Base URL for FundInfo document downloads (direct, no auth)",
    )

    # GPTAdvisor Data API
    gptadvisor_base_url: str = Field(
        default="https://dataapi-pre.gptadvisor.com",
        description="GPTAdvisor Data API base URL (e.g. 'https://domain.com' or 'http://192.168.1.10:8080')",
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
    gptadvisor_verify_ssl: bool = Field(
        default=True,
        description="Verify SSL certificates for GPTAdvisor API (disable for internal IP access)",
    )


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()
