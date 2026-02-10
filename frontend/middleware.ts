import { NextRequest, NextResponse } from "next/server";

/**
 * Next.js middleware — intentionally a no-op.
 *
 * Authentication is handled by:
 * 1. Backend: validates JWT from httpOnly cookies on every API call
 * 2. AuthProvider (client): calls /auth/me on mount, redirects to /login if unauthenticated
 *
 * The access_token cookie has path="/api" so it's invisible to page navigations,
 * making server-side cookie checks impossible here. This is by design (security).
 */
export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|img).*)",
  ],
};
