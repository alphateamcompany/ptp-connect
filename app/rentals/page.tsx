import { getRentalOrders, getFormDataOptions } from "./actions";
import { RentalsView } from "@/components/rentals/rentals-view";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function RentalsPage({
  searchParams,
}: {
  searchParams?: Promise<{ search?: string | string[] }>;
}) {
  const session = await requireSession();
  const [ordersRes, options, resolvedParams] = await Promise.all([
    getRentalOrders(),
    getFormDataOptions(),
    searchParams ?? Promise.resolve({} as { search?: string | string[] }),
  ]);

  const initialOrders = ordersRes.success && ordersRes.data ? ordersRes.data : [];
  const rawSearch = resolvedParams?.search;
  const initialSearch = Array.isArray(rawSearch) ? rawSearch[0] ?? "" : rawSearch ?? "";

  return (
    <RentalsView
      initialOrders={initialOrders}
      customers={options.customers}
      generators={options.generators}
      initialSearch={initialSearch}
      userRole={session.role}
    />
  );
}
