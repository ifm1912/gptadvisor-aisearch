"""Custom exceptions and error handling."""

from typing import Any

from fastapi import HTTPException

# Use HTTP status codes directly to avoid deprecation warnings
HTTP_400_BAD_REQUEST = 400
HTTP_409_CONFLICT = 409
HTTP_422_UNPROCESSABLE_CONTENT = 422
HTTP_429_TOO_MANY_REQUESTS = 429
HTTP_500_INTERNAL_SERVER_ERROR = 500
HTTP_504_GATEWAY_TIMEOUT = 504


class AppException(Exception):
    """Base application exception."""

    def __init__(
        self,
        code: str,
        message: str,
        status_code: int = HTTP_400_BAD_REQUEST,
        details: dict[str, Any] | None = None,
    ):
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        super().__init__(message)

    def to_dict(self) -> dict[str, Any]:
        """Convert to error response dict."""
        return {
            "error": {
                "code": self.code,
                "message": self.message,
                "details": self.details if self.details else None,
            }
        }


# ============================================================================
# Query/Search Exceptions
# ============================================================================


class InvalidQueryError(AppException):
    """Invalid natural language query."""

    def __init__(self, message: str = "Invalid query", details: dict | None = None):
        super().__init__(
            code="INVALID_QUERY",
            message=message,
            status_code=HTTP_400_BAD_REQUEST,
            details=details,
        )


class InvalidQuerySpecError(AppException):
    """Invalid QuerySpec structure."""

    def __init__(self, message: str = "Invalid query specification", details: dict | None = None):
        super().__init__(
            code="INVALID_QUERY_SPEC",
            message=message,
            status_code=HTTP_400_BAD_REQUEST,
            details=details,
        )


class InvalidColumnError(AppException):
    """Column does not exist in schema."""

    def __init__(self, column: str):
        super().__init__(
            code="INVALID_COLUMN",
            message=f"Column '{column}' does not exist",
            status_code=HTTP_422_UNPROCESSABLE_CONTENT,
            details={"column": column},
        )


class InvalidOperatorError(AppException):
    """Operator not valid for column type."""

    def __init__(self, operator: str, column: str, column_type: str):
        super().__init__(
            code="INVALID_OPERATOR",
            message=f"Operator '{operator}' is not valid for column '{column}' of type '{column_type}'",
            status_code=HTTP_422_UNPROCESSABLE_CONTENT,
            details={"operator": operator, "column": column, "column_type": column_type},
        )


class InvalidExposureTypeError(AppException):
    """Invalid exposure type."""

    def __init__(self, exposure_type: str):
        super().__init__(
            code="INVALID_EXPOSURE_TYPE",
            message=f"Exposure type '{exposure_type}' is not valid",
            status_code=HTTP_422_UNPROCESSABLE_CONTENT,
            details={"exposure_type": exposure_type},
        )


class MaxDepthExceededError(AppException):
    """Filter group nesting exceeds maximum depth."""

    def __init__(self, max_depth: int = 5):
        super().__init__(
            code="MAX_DEPTH_EXCEEDED",
            message=f"Filter group nesting exceeds maximum depth of {max_depth}",
            status_code=HTTP_422_UNPROCESSABLE_CONTENT,
            details={"max_depth": max_depth},
        )


# ============================================================================
# Agent Exceptions
# ============================================================================


class AgentTimeoutError(AppException):
    """Agent execution timed out."""

    def __init__(self, timeout_seconds: int):
        super().__init__(
            code="AGENT_TIMEOUT",
            message=f"Agent execution timed out after {timeout_seconds} seconds",
            status_code=HTTP_504_GATEWAY_TIMEOUT,
            details={"timeout_seconds": timeout_seconds},
        )


class AgentError(AppException):
    """Internal agent error."""

    def __init__(self, message: str = "Agent execution failed", details: dict | None = None):
        super().__init__(
            code="AGENT_ERROR",
            message=message,
            status_code=HTTP_500_INTERNAL_SERVER_ERROR,
            details=details,
        )


# ============================================================================
# Rate Limiting
# ============================================================================


class RateLimitExceededError(AppException):
    """Rate limit exceeded."""

    def __init__(self, retry_after: int):
        super().__init__(
            code="RATE_LIMITED",
            message="Too many requests. Please try again later.",
            status_code=HTTP_429_TOO_MANY_REQUESTS,
            details={"retry_after_seconds": retry_after},
        )


# ============================================================================
# Auth Exceptions
# ============================================================================

HTTP_401_UNAUTHORIZED = 401
HTTP_403_FORBIDDEN = 403


class AuthenticationError(AppException):
    """Authentication failed (invalid credentials, expired token, etc.)."""

    def __init__(self, message: str = "Authentication required", details: dict | None = None):
        super().__init__(
            code="AUTHENTICATION_ERROR",
            message=message,
            status_code=HTTP_401_UNAUTHORIZED,
            details=details,
        )


class AuthorizationError(AppException):
    """User does not have required permissions."""

    def __init__(self, message: str = "Insufficient permissions", details: dict | None = None):
        super().__init__(
            code="AUTHORIZATION_ERROR",
            message=message,
            status_code=HTTP_403_FORBIDDEN,
            details=details,
        )


class AccountLockedError(AppException):
    """Account temporarily locked due to too many failed login attempts."""

    def __init__(self, retry_after_minutes: int):
        super().__init__(
            code="ACCOUNT_LOCKED",
            message="Account temporarily locked. Please try again later.",
            status_code=HTTP_429_TOO_MANY_REQUESTS,
            details={"retry_after_minutes": retry_after_minutes},
        )


class ConflictError(AppException):
    """Resource already exists (duplicate email, username, etc.)."""

    def __init__(self, message: str = "Resource already exists", details: dict | None = None):
        super().__init__(
            code="CONFLICT",
            message=message,
            status_code=HTTP_409_CONFLICT,
            details=details,
        )


# ============================================================================
# Database Exceptions
# ============================================================================


class DatabaseError(AppException):
    """Database error."""

    def __init__(self, message: str = "Database error", details: dict | None = None):
        super().__init__(
            code="DATABASE_ERROR",
            message=message,
            status_code=HTTP_500_INTERNAL_SERVER_ERROR,
            details=details,
        )


# ============================================================================
# External API Exceptions
# ============================================================================


class ExternalAPIError(AppException):
    """External API error (GPTAdvisor Data API)."""

    def __init__(self, message: str = "External API error", details: dict | None = None):
        super().__init__(
            code="EXTERNAL_API_ERROR",
            message=message,
            status_code=HTTP_500_INTERNAL_SERVER_ERROR,
            details=details,
        )
