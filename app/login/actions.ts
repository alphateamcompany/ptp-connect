"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  authenticateDemoUser,
  canAccessPath,
  DEMO_ACCOUNTS,
  getDefaultRouteForRole,
  type UserRole,
} from "@/lib/auth-shared";
import { createSession, deleteSession } from "@/lib/session";

export interface LoginActionState {
  error?: string;
  email?: string;
}

function resolvePostLoginDestination(
  role: UserRole,
  nextParam: FormDataEntryValue | null
): string {
  const defaultRoute = getDefaultRouteForRole(role);
  if (typeof nextParam !== "string") return defaultRoute;

  const trimmed = nextParam.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed === "/login" ||
    trimmed === "/"
  ) {
    return defaultRoute;
  }

  return canAccessPath(role, trimmed) ? trimmed : defaultRoute;
}

export async function loginAction(
  _prevState: LoginActionState | undefined,
  formData: FormData
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const nextPath = formData.get("next");

  if (!email || !password) {
    return {
      error: "Please enter both email address and password.",
      email,
    };
  }

  const user = authenticateDemoUser(email, password);
  if (!user) {
    return {
      error:
        process.env.NODE_ENV !== "production"
          ? "Invalid email or password. Use one of the demo accounts below."
          : "Invalid email or password.",
      email,
    };
  }

  await createSession(user);
  revalidatePath("/", "layout");
  redirect(resolvePostLoginDestination(user.role, nextPath));
}

export async function demoLoginAction(
  role: UserRole,
  nextPath?: string | null
): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    redirect("/login");
  }

  const account = DEMO_ACCOUNTS.find((acc) => acc.role === role);
  if (!account) {
    redirect("/login");
  }

  await createSession({
    userId: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
  });

  revalidatePath("/", "layout");

  const safeNext =
    nextPath &&
    nextPath.startsWith("/") &&
    !nextPath.startsWith("//") &&
    nextPath !== "/login" &&
    nextPath !== "/" &&
    canAccessPath(account.role, nextPath)
      ? nextPath
      : getDefaultRouteForRole(account.role);

  redirect(safeNext);
}

export async function logoutAction(): Promise<void> {
  await deleteSession();
  revalidatePath("/", "layout");
  redirect("/login");
}
