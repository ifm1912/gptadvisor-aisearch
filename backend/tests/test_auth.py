"""Tests for authentication system."""

import asyncio
from datetime import UTC, datetime, timedelta
from unittest.mock import patch

import jwt
import pytest
from fastapi.testclient import TestClient

from app.core.auth_database import auth_session_maker, init_auth_db
from app.core.config import settings
from app.main import app
from app.services.auth_service import auth_service


# ============================================================================
# Fixtures
# ============================================================================


@pytest.fixture(autouse=True)
def setup_auth_db():
    """Initialize auth DB before each test and clean up stale state."""
    async def _init_and_clean():
        await init_auth_db()
        # Reset all users' transient state from previous test runs
        async with auth_session_maker() as db:
            from sqlalchemy import update
            from app.models.user import User
            await db.execute(
                update(User).values(
                    failed_login_attempts=0,
                    locked_until=None,
                )
            )
            await db.commit()

    asyncio.run(_init_and_clean())
    yield


@pytest.fixture
def client():
    """Create test client."""
    return TestClient(app)


@pytest.fixture
def admin_user():
    """Create an admin user and return credentials (reset state if existing)."""
    async def _create():
        async with auth_session_maker() as db:
            from sqlalchemy import select
            from app.models.user import User

            result = await db.execute(select(User).where(User.username == "testadmin"))
            existing = result.scalar_one_or_none()
            if existing:
                # Reset to known good state
                existing.hashed_password = auth_service.hash_password("AdminPass123")
                existing.token_version = 0
                existing.failed_login_attempts = 0
                existing.locked_until = None
                existing.is_active = 1
                existing.role = "admin"
                await db.commit()
                return existing

            user = await auth_service.create_user(
                db=db,
                username="testadmin",
                email="admin@test.com",
                password="AdminPass123",
                role="admin",
            )
            await db.commit()
            return user

    return asyncio.run(_create())


@pytest.fixture
def viewer_user():
    """Create a viewer user and return credentials (reset state if existing)."""
    async def _create():
        async with auth_session_maker() as db:
            from sqlalchemy import select
            from app.models.user import User

            result = await db.execute(select(User).where(User.username == "testviewer"))
            existing = result.scalar_one_or_none()
            if existing:
                existing.hashed_password = auth_service.hash_password("ViewerPass123")
                existing.token_version = 0
                existing.failed_login_attempts = 0
                existing.locked_until = None
                existing.is_active = 1
                existing.role = "viewer"
                await db.commit()
                return existing

            user = await auth_service.create_user(
                db=db,
                username="testviewer",
                email="viewer@test.com",
                password="ViewerPass123",
                role="viewer",
            )
            await db.commit()
            return user

    return asyncio.run(_create())


@pytest.fixture
def admin_cookies(client, admin_user):
    """Login as admin and return cookies."""
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "AdminPass123"},
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert response.status_code == 200
    return response.cookies


@pytest.fixture
def viewer_cookies(client, viewer_user):
    """Login as viewer and return cookies."""
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "viewer@test.com", "password": "ViewerPass123"},
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert response.status_code == 200
    return response.cookies


# ============================================================================
# Login Tests
# ============================================================================


class TestLogin:
    """Tests for POST /api/v1/auth/login."""

    def test_login_valid(self, client, admin_user):
        """Test successful login sets cookies."""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@test.com", "password": "AdminPass123"},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["user"]["username"] == "testadmin"
        assert data["user"]["role"] == "admin"
        assert "access_token" in response.cookies
        assert "refresh_token" in response.cookies

    def test_login_invalid_password(self, client, admin_user):
        """Test login with wrong password."""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@test.com", "password": "wrongpassword"},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )

        assert response.status_code == 401

    def test_login_nonexistent_user(self, client):
        """Test login with non-existent user returns same error (anti-enumeration)."""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "doesnotexist@test.com", "password": "somepassword"},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )

        assert response.status_code == 401
        # Should be same generic message
        data = response.json()
        assert "Credenciales incorrectas" in data["error"]["message"]

    def test_login_empty_fields(self, client):
        """Test login with empty fields."""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "", "password": ""},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 422

    def test_login_without_csrf_header_fails(self, client, admin_user):
        """Test login without X-Requested-With header is rejected."""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@test.com", "password": "AdminPass123"},
        )
        assert response.status_code == 401
        assert "X-Requested-With" in response.json()["error"]["message"]

    def test_login_lockout(self, client):
        """Test account lockout after too many failed attempts."""
        # Create a dedicated user for lockout testing to avoid side effects
        async def _create_lockout_user():
            async with auth_session_maker() as db:
                from sqlalchemy import select
                from app.models.user import User
                result = await db.execute(select(User).where(User.username == "lockoutuser"))
                existing = result.scalar_one_or_none()
                if existing:
                    # Reset failed attempts
                    existing.failed_login_attempts = 0
                    existing.locked_until = None
                    await db.commit()
                    return existing
                user = await auth_service.create_user(
                    db=db, username="lockoutuser", email="lockout@test.com",
                    password="LockoutPass123", role="viewer",
                )
                await db.commit()
                return user

        asyncio.run(_create_lockout_user())

        # Override threshold for faster testing
        original = settings.auth_lockout_threshold
        settings.auth_lockout_threshold = 3

        try:
            for _ in range(3):
                client.post(
                    "/api/v1/auth/login",
                    json={"email": "lockout@test.com", "password": "wrong"},
                    headers={"X-Requested-With": "XMLHttpRequest"},
                )

            # Next attempt should show locked
            response = client.post(
                "/api/v1/auth/login",
                json={"email": "lockout@test.com", "password": "wrong"},
                headers={"X-Requested-With": "XMLHttpRequest"},
            )
            assert response.status_code == 429
        finally:
            settings.auth_lockout_threshold = original


# ============================================================================
# Token Tests
# ============================================================================


class TestTokens:
    """Tests for JWT token handling."""

    def test_access_token_expired(self, client, admin_user):
        """Test expired access token is rejected."""
        async def _create_expired():
            async with auth_session_maker() as db:
                user = await auth_service.get_user_by_id(db, admin_user.id)
                payload = {
                    "sub": str(user.id),
                    "role": user.role,
                    "tv": user.token_version,
                    "type": "access",
                    "iat": datetime.now(UTC) - timedelta(hours=1),
                    "exp": datetime.now(UTC) - timedelta(minutes=1),
                }
                return jwt.encode(payload, settings.jwt_secret_key, algorithm="HS256")

        expired_token = asyncio.run(_create_expired())
        client.cookies.set("access_token", expired_token)

        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401

    def test_token_wrong_secret(self, client, admin_user):
        """Test token signed with wrong secret."""
        payload = {
            "sub": str(admin_user.id),
            "role": "admin",
            "tv": 0,
            "type": "access",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=15),
        }
        bad_token = jwt.encode(payload, "wrong-secret", algorithm="HS256")
        client.cookies.set("access_token", bad_token)

        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401

    def test_token_algorithm_none_rejected(self, client, admin_user):
        """Test that 'none' algorithm is rejected."""
        # Manually craft a token with 'none' algorithm
        import base64
        header = base64.urlsafe_b64encode(b'{"alg":"none","typ":"JWT"}').rstrip(b'=')
        payload_data = {
            "sub": str(admin_user.id),
            "role": "admin",
            "tv": 0,
            "type": "access",
            "exp": int((datetime.now(UTC) + timedelta(hours=1)).timestamp()),
        }
        import json
        payload_bytes = base64.urlsafe_b64encode(json.dumps(payload_data).encode()).rstrip(b'=')
        none_token = f"{header.decode()}.{payload_bytes.decode()}."

        client.cookies.set("access_token", none_token)
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401

    def test_refresh_token_rotation(self, client, admin_user):
        """Test refresh token issues new tokens."""
        # First login
        login_response = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@test.com", "password": "AdminPass123"},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert login_response.status_code == 200

        # Refresh
        refresh_response = client.post(
            "/api/v1/auth/refresh",
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert refresh_response.status_code == 200

    def test_token_version_revocation(self, client, admin_user):
        """Test that incrementing token_version invalidates old tokens."""
        # Login
        login_response = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@test.com", "password": "AdminPass123"},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert login_response.status_code == 200

        # Verify we can access /me
        me_response = client.get("/api/v1/auth/me")
        assert me_response.status_code == 200

        # Increment token_version (simulating logout)
        async def _increment():
            async with auth_session_maker() as db:
                user = await auth_service.get_user_by_id(db, admin_user.id)
                await auth_service.increment_token_version(db, user)
                await db.commit()

        asyncio.run(_increment())

        # Old token should now be revoked
        me_response2 = client.get("/api/v1/auth/me")
        assert me_response2.status_code == 401


# ============================================================================
# CSRF Tests
# ============================================================================


class TestCSRF:
    """Tests for CSRF protection."""

    def test_post_without_csrf_header_fails(self, client, admin_cookies):
        """Test POST without X-Requested-With header is rejected."""
        # Try protected endpoint without CSRF header
        response = client.post(
            "/api/v1/search/structured",
            json={"querySpec": {"base": "instruments", "filters": {"id": "root", "logicalOperator": "AND", "children": []}, "columns": ["name"], "sort": [], "page": 1, "pageSize": 25}},
        )
        assert response.status_code == 401

    def test_post_with_csrf_header_succeeds(self, client, admin_cookies):
        """Test POST with X-Requested-With header works."""
        response = client.post(
            "/api/v1/search/structured",
            json={"querySpec": {"base": "instruments", "filters": {"id": "root", "logicalOperator": "AND", "children": []}, "columns": ["name"], "sort": [], "page": 1, "pageSize": 25}},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        # 200 or 500 (no DB), but NOT 401
        assert response.status_code in [200, 500]

    def test_get_without_csrf_header_succeeds(self, client, admin_cookies):
        """Test GET doesn't require X-Requested-With."""
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 200


# ============================================================================
# Logout Tests
# ============================================================================


class TestLogout:
    """Tests for POST /api/v1/auth/logout."""

    def test_logout_clears_cookies(self, client, admin_cookies):
        """Test logout clears auth cookies."""
        response = client.post(
            "/api/v1/auth/logout",
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 200

        # After logout, /me should fail
        me_response = client.get("/api/v1/auth/me")
        assert me_response.status_code == 401


# ============================================================================
# Protected Endpoint Tests
# ============================================================================


class TestProtectedEndpoints:
    """Test that endpoints require authentication."""

    def test_schema_requires_auth(self, client):
        """Test GET /schema requires auth."""
        response = client.get("/api/v1/schema")
        assert response.status_code == 401

    def test_filter_categories_requires_auth(self, client):
        """Test GET /filters/categories requires auth."""
        response = client.get("/api/v1/filters/categories")
        assert response.status_code == 401

    def test_search_structured_requires_auth(self, client):
        """Test POST /search/structured requires auth."""
        response = client.post(
            "/api/v1/search/structured",
            json={"querySpec": {}},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 401

    def test_quick_search_requires_auth(self, client):
        """Test GET /search/quick requires auth."""
        response = client.get("/api/v1/search/quick?q=test")
        assert response.status_code == 401

    def test_featured_funds_requires_auth(self, client):
        """Test GET /funds/featured requires auth."""
        response = client.get("/api/v1/funds/featured")
        assert response.status_code == 401

    def test_authenticated_schema_works(self, client, admin_cookies):
        """Test GET /schema works with auth."""
        response = client.get("/api/v1/schema")
        assert response.status_code == 200


# ============================================================================
# Admin Endpoint Tests
# ============================================================================


class TestAdminEndpoints:
    """Tests for admin CRUD endpoints."""

    def test_list_users(self, client, admin_cookies):
        """Test admin can list users."""
        response = client.get("/api/v1/admin/users")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    def test_create_user(self, client, admin_cookies):
        """Test admin can create user."""
        import uuid
        suffix = uuid.uuid4().hex[:8]
        response = client.post(
            "/api/v1/admin/users",
            json={
                "username": f"newuser_{suffix}",
                "email": f"new_{suffix}@test.com",
                "password": "NewPass123",
                "role": "viewer",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["username"] == f"newuser_{suffix}"
        assert data["role"] == "viewer"

    def test_create_duplicate_username_fails(self, client, admin_cookies, admin_user):
        """Test creating user with existing username returns 409."""
        response = client.post(
            "/api/v1/admin/users",
            json={
                "username": "testadmin",
                "email": "different@test.com",
                "password": "DupePass123",
                "role": "viewer",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 409

    def test_create_duplicate_email_fails(self, client, admin_cookies, admin_user):
        """Test creating user with existing email returns 409."""
        response = client.post(
            "/api/v1/admin/users",
            json={
                "username": "uniqueuser",
                "email": "admin@test.com",
                "password": "DupePass123",
                "role": "viewer",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 409

    def test_viewer_cannot_access_admin(self, client, viewer_cookies):
        """Test viewer cannot access admin endpoints."""
        response = client.get("/api/v1/admin/users")
        assert response.status_code == 403

    def test_viewer_cannot_create_user(self, client, viewer_cookies):
        """Test viewer cannot create users."""
        response = client.post(
            "/api/v1/admin/users",
            json={
                "username": "hacker",
                "email": "h@test.com",
                "password": "Hacked123",
                "role": "admin",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 403

    def test_admin_cannot_delete_self(self, client, admin_cookies, admin_user):
        """Test admin cannot delete their own account."""
        response = client.delete(
            f"/api/v1/admin/users/{admin_user.id}",
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 403

    def test_admin_update_user(self, client, admin_cookies, viewer_user):
        """Test admin can update another user."""
        response = client.put(
            f"/api/v1/admin/users/{viewer_user.id}",
            json={"email": "updated@test.com", "role": "admin"},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "updated@test.com"

    def test_admin_reset_password(self, client, admin_cookies, viewer_user):
        """Test admin can reset user password."""
        response = client.post(
            f"/api/v1/admin/users/{viewer_user.id}/reset-password",
            json={"new_password": "NewPassword123"},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 200

    def test_admin_delete_user(self, client, admin_cookies, viewer_user):
        """Test admin can delete another user."""
        response = client.delete(
            f"/api/v1/admin/users/{viewer_user.id}",
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 200


# ============================================================================
# Password Tests
# ============================================================================


class TestPassword:
    """Tests for password management.

    Each test creates its own dedicated user to avoid side effects
    from password changes affecting other tests.
    """

    def _create_password_user(self, suffix):
        """Helper: create a dedicated user for password tests."""
        username = f"pwduser_{suffix}"
        password = "OriginalPass123"

        async def _create():
            async with auth_session_maker() as db:
                from sqlalchemy import select
                from app.models.user import User
                result = await db.execute(select(User).where(User.username == username))
                existing = result.scalar_one_or_none()
                if existing:
                    # Reset password and token_version
                    existing.hashed_password = auth_service.hash_password(password)
                    existing.token_version = 0
                    await db.commit()
                    return existing
                user = await auth_service.create_user(
                    db=db, username=username, email=f"{username}@test.com",
                    password=password, role="admin",
                )
                await db.commit()
                return user

        asyncio.run(_create())
        email = f"{username}@test.com"
        return email, password

    def _login(self, client, email, password):
        """Helper: login and return response."""
        return client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": password},
            headers={"X-Requested-With": "XMLHttpRequest"},
        )

    def test_change_password_correct(self, client):
        """Test changing password with correct current password."""
        email, password = self._create_password_user("correct")
        self._login(client, email, password)

        response = client.put(
            "/api/v1/auth/me/password",
            json={
                "current_password": password,
                "new_password": "newAdminPass123",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 200

    def test_change_password_wrong_current(self, client):
        """Test changing password with wrong current password."""
        email, password = self._create_password_user("wrong")
        self._login(client, email, password)

        response = client.put(
            "/api/v1/auth/me/password",
            json={
                "current_password": "wrongpassword",
                "new_password": "NewPass123",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 401

    def test_change_password_too_short(self, client):
        """Test changing password with too short new password."""
        email, password = self._create_password_user("short")
        self._login(client, email, password)

        response = client.put(
            "/api/v1/auth/me/password",
            json={
                "current_password": password,
                "new_password": "short",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 422

    def test_change_password_increments_token_version(self, client):
        """Test changing password increments token_version."""
        email, password = self._create_password_user("version")
        self._login(client, email, password)

        # Change password
        response = client.put(
            "/api/v1/auth/me/password",
            json={
                "current_password": password,
                "new_password": "newAdminPass123",
            },
            headers={"X-Requested-With": "XMLHttpRequest"},
        )
        assert response.status_code == 200

        # Old token should now be revoked (token_version incremented)
        me_response = client.get("/api/v1/auth/me")
        assert me_response.status_code == 401


# ============================================================================
# Auth Service Unit Tests
# ============================================================================


class TestAuthService:
    """Unit tests for AuthService."""

    def test_hash_and_verify_password(self):
        """Test password hashing and verification."""
        hashed = auth_service.hash_password("testpassword")
        assert auth_service.verify_password("testpassword", hashed)
        assert not auth_service.verify_password("wrongpassword", hashed)

    def test_create_access_token_structure(self, admin_user):
        """Test access token has correct claims (no role — role is checked from DB)."""
        token = auth_service.create_access_token(admin_user)
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert payload["sub"] == str(admin_user.id)
        assert "role" not in payload  # Role must NOT be in token
        assert payload["type"] == "access"
        assert "exp" in payload
        assert "iat" in payload

    def test_create_refresh_token_structure(self, admin_user):
        """Test refresh token has correct claims."""
        token = auth_service.create_refresh_token(admin_user)
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert payload["sub"] == str(admin_user.id)
        assert payload["type"] == "refresh"
        assert "tv" in payload


# ============================================================================
# Me Endpoint Tests
# ============================================================================


class TestMeEndpoint:
    """Tests for GET /api/v1/auth/me."""

    def test_me_authenticated(self, client, admin_cookies):
        """Test /me returns current user info."""
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 200
        data = response.json()
        assert data["username"] == "testadmin"
        assert data["role"] == "admin"

    def test_me_unauthenticated(self, client):
        """Test /me without auth returns 401."""
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401
