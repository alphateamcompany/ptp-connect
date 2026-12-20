import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DEMO_ACCOUNTS, getDefaultRouteForRole } from "@/lib/auth-shared";
import { getSession } from "@/lib/session";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign In · PTP - Connect",
  description: "Sign in to PTP Connect generator fleet & rental management portal",
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string | string[] }>;
}) {
  const session = await getSession();
  if (session) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const resolved = searchParams
    ? await searchParams
    : ({} as { next?: string | string[] });
  const rawNext = resolved?.next;
  const nextPath = Array.isArray(rawNext) ? rawNext[0] : rawNext;

  const isLocalDev = process.env.NODE_ENV !== "production";

  return (
    <LoginForm
      nextPath={nextPath ?? null}
      demoAccounts={isLocalDev ? DEMO_ACCOUNTS : []}
    />
  );
}
