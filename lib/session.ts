import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  getDefaultRouteForRole,
  signSessionToken,
  verifySessionToken,
  type SessionUser,
  type UserRole,
} from "@/lib/auth-shared";

async function shouldUseSecureCookie(): Promise<boolean> {
  try {
    const headerList = await headers();
    const proto = headerList.get("x-forwarded-proto");
    if (proto) {
      return proto.split(",")[0].trim() === "https";
    }
    const origin = headerList.get("origin") || headerList.get("referer");
    if (origin) {
      return origin.startsWith("https://");
    }
  } catch {
    // Fallback below if headers() is unavailable
  }
  return false;
}

export async function createSession(user: SessionUser): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);
  const token = await signSessionToken({
    ...user,
    exp: expiresAt.getTime(),
  });

  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  return {
    userId: payload.userId,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
});

export async function requireSession(
  allowedRoles?: UserRole[]
): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    redirect(getDefaultRouteForRole(session.role));
  }

  return session;
}

export async function requireActionSession(
  allowedRoles?: UserRole[]
): Promise<{ user: SessionUser; error?: never } | { user?: never; error: string }> {
  const session = await getSession();
  if (!session) {
    return { error: "Authentication required. Please sign in again." };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return { error: "You do not have permission to perform this action." };
  }

  return { user: session };
}
