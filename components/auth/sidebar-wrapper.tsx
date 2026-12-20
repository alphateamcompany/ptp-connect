import { getSession } from "@/lib/session";
import { Sidebar } from "@/components/sidebar";

export async function SidebarWrapper() {
  const session = await getSession();
  const showFinance = process.env.NODE_ENV !== "production";
  return <Sidebar user={session} showFinance={showFinance} />;
}
