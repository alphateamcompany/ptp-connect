import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";

export default async function DispatchPage() {
  await requireSession(["admin"]);
  redirect("/transport");
}
