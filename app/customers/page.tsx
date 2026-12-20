import { getCustomers } from "./actions";
import { CustomersView } from "@/components/customers/customers-view";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  await requireSession(["admin", "manager"]);
  const result = await getCustomers();
  const initialCustomers = result.success && result.data ? result.data : [];

  return <CustomersView initialCustomers={initialCustomers} />;
}
