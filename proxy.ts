import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE_NAME } from "./lib/auth/constants";

// Optimistic redirect only — presence of the cookie, not its validity, is checked here.
// Real verification happens server-side in each page/API route via lib/auth/session.ts,
// per Next's guidance that Proxy should not be relied on as a full auth solution.
// /volunteer doesn't need an entry here: it's a single route that server-renders either
// the login form or the dashboard depending on session state, so there's no separate
// protected URL to intercept.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const hasSession = request.cookies.has(ADMIN_SESSION_COOKIE_NAME);
    if (!hasSession) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
