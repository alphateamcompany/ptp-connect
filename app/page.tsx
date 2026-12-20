import { redirect } from "next/navigation";
import { getDefaultRouteForRole } from "@/lib/auth-shared";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  redirect(getDefaultRouteForRole(session.role));
}
