#!/usr/bin/env python
"""CLI tool for managing auth users.

Usage:
    python manage_users.py create-admin --username admin --email admin@co.com [--prompt-password]
    python manage_users.py create-user --username viewer1 --email v@co.com [--prompt-password]
    python manage_users.py list
    python manage_users.py reset-password --username admin [--prompt-password]
    python manage_users.py deactivate --username viewer1
    python manage_users.py activate --username viewer1
    python manage_users.py delete --username viewer1
"""

import argparse
import asyncio
import getpass
import secrets
import sys

# Ensure app imports work
sys.path.insert(0, ".")

from app.core.auth_database import auth_session_maker, init_auth_db
from app.models.user import User
from app.services.auth_service import auth_service
from sqlalchemy import select


async def _get_user_by_username(db, username: str) -> User | None:
    result = await db.execute(select(User).where(User.username == username))
    return result.scalar_one_or_none()


def _get_password(args, purpose: str = "password") -> str:
    """Get password from args or prompt."""
    if getattr(args, "prompt_password", False):
        pw = getpass.getpass(f"Enter {purpose}: ")
        pw2 = getpass.getpass(f"Confirm {purpose}: ")
        if pw != pw2:
            print("Error: Passwords do not match.")
            sys.exit(1)
        return pw
    if hasattr(args, "password") and args.password:
        return args.password
    # Generate random password
    pw = secrets.token_urlsafe(16)
    print(f"Generated password: {pw}")
    return pw


async def cmd_create(args, role: str):
    await init_auth_db()
    password = _get_password(args)

    if len(password) < 8:
        print("Error: Password must be at least 8 characters.")
        sys.exit(1)

    async with auth_session_maker() as db:
        existing = await _get_user_by_username(db, args.username)
        if existing:
            print(f"Error: User '{args.username}' already exists.")
            sys.exit(1)

        user = await auth_service.create_user(
            db=db,
            username=args.username,
            email=args.email,
            password=password,
            role=role,
        )
        await db.commit()
        print(f"Created {role} user: {user.username} (id={user.id}, email={user.email})")


async def cmd_list(args):
    await init_auth_db()
    async with auth_session_maker() as db:
        users = await auth_service.list_users(db)
        if not users:
            print("No users found.")
            return
        print(f"{'ID':<5} {'Username':<20} {'Email':<30} {'Role':<10} {'Active':<8}")
        print("-" * 73)
        for u in users:
            print(f"{u.id:<5} {u.username:<20} {u.email:<30} {u.role:<10} {'Yes' if u.is_active else 'No':<8}")


async def cmd_reset_password(args):
    await init_auth_db()
    password = _get_password(args, "new password")

    if len(password) < 8:
        print("Error: Password must be at least 8 characters.")
        sys.exit(1)

    async with auth_session_maker() as db:
        user = await _get_user_by_username(db, args.username)
        if not user:
            print(f"Error: User '{args.username}' not found.")
            sys.exit(1)

        await auth_service.admin_reset_password(db, user.id, password)
        await db.commit()
        print(f"Password reset for user: {args.username}")


async def cmd_deactivate(args):
    await init_auth_db()
    async with auth_session_maker() as db:
        user = await _get_user_by_username(db, args.username)
        if not user:
            print(f"Error: User '{args.username}' not found.")
            sys.exit(1)

        await auth_service.update_user(db, user.id, is_active=False)
        await db.commit()
        print(f"Deactivated user: {args.username}")


async def cmd_activate(args):
    await init_auth_db()
    async with auth_session_maker() as db:
        user = await _get_user_by_username(db, args.username)
        if not user:
            print(f"Error: User '{args.username}' not found.")
            sys.exit(1)

        await auth_service.update_user(db, user.id, is_active=True)
        await db.commit()
        print(f"Activated user: {args.username}")


async def cmd_delete(args):
    await init_auth_db()
    async with auth_session_maker() as db:
        user = await _get_user_by_username(db, args.username)
        if not user:
            print(f"Error: User '{args.username}' not found.")
            sys.exit(1)

        await auth_service.delete_user(db, user.id)
        await db.commit()
        print(f"Deleted user: {args.username}")


def main():
    parser = argparse.ArgumentParser(description="Manage auth users")
    subparsers = parser.add_subparsers(dest="command", required=True)

    # create-admin
    p_admin = subparsers.add_parser("create-admin", help="Create an admin user")
    p_admin.add_argument("--username", required=True)
    p_admin.add_argument("--email", required=True)
    p_admin.add_argument("--password", default=None, help="Password (or use --prompt-password)")
    p_admin.add_argument("--prompt-password", action="store_true", help="Prompt for password securely")

    # create-user
    p_user = subparsers.add_parser("create-user", help="Create a viewer user")
    p_user.add_argument("--username", required=True)
    p_user.add_argument("--email", required=True)
    p_user.add_argument("--password", default=None, help="Password (or use --prompt-password)")
    p_user.add_argument("--prompt-password", action="store_true", help="Prompt for password securely")

    # list
    subparsers.add_parser("list", help="List all users")

    # reset-password
    p_reset = subparsers.add_parser("reset-password", help="Reset user password")
    p_reset.add_argument("--username", required=True)
    p_reset.add_argument("--password", default=None, help="New password (or use --prompt-password)")
    p_reset.add_argument("--prompt-password", action="store_true", help="Prompt for password securely")

    # deactivate
    p_deact = subparsers.add_parser("deactivate", help="Deactivate a user")
    p_deact.add_argument("--username", required=True)

    # activate
    p_act = subparsers.add_parser("activate", help="Activate a user")
    p_act.add_argument("--username", required=True)

    # delete
    p_del = subparsers.add_parser("delete", help="Delete a user")
    p_del.add_argument("--username", required=True)

    args = parser.parse_args()

    if args.command == "create-admin":
        asyncio.run(cmd_create(args, "admin"))
    elif args.command == "create-user":
        asyncio.run(cmd_create(args, "viewer"))
    elif args.command == "list":
        asyncio.run(cmd_list(args))
    elif args.command == "reset-password":
        asyncio.run(cmd_reset_password(args))
    elif args.command == "deactivate":
        asyncio.run(cmd_deactivate(args))
    elif args.command == "activate":
        asyncio.run(cmd_activate(args))
    elif args.command == "delete":
        asyncio.run(cmd_delete(args))


if __name__ == "__main__":
    main()
