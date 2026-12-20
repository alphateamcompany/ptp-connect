import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";

export default async function ReturnsPage() {
  await requireSession(["admin"]);
  redirect("/transport");
}
