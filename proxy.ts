import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  canAccessPath,
  getDefaultRouteForRole,
  verifySessionToken,
} from "@/lib/auth-shared";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Let Server Action POST requests pass through so the action itself returns a structured error
  if (request.headers.get("next-action")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  const isLoginRoute = pathname === "/login";

  if (!session) {
    if (isLoginRoute) {
      return NextResponse.next();
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated users visiting /login or / go to their role's default workspace
  if (isLoginRoute || pathname === "/") {
    return NextResponse.redirect(
      new URL(getDefaultRouteForRole(session.role), request.url)
    );
  }

  // Enforce role-based route access
  if (!canAccessPath(session.role, pathname)) {
    return NextResponse.redirect(
      new URL(getDefaultRouteForRole(session.role), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
