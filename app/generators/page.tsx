import { type Generator, type RentalOrder } from "@/lib/db/schema";
import { GeneratorsView } from "@/components/generators/generators-view";
import { getCachedGeneratorsWithLocations, getCachedRentalOrders } from "@/lib/data-cache";
import { buildGeneratorOrderHistoryMap } from "@/lib/sync-generators";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function GeneratorsPage() {
  const session = await requireSession();
  let initialGenerators: Generator[] = [];
  let orderHistoryByGeneratorId: Record<number, RentalOrder[]> = {};

  try {
    const [gens, orders] = await Promise.all([
      getCachedGeneratorsWithLocations(),
      getCachedRentalOrders(),
    ]);
    initialGenerators = gens;
    orderHistoryByGeneratorId = buildGeneratorOrderHistoryMap(gens, orders);
  } catch (err) {
    console.error("Error loading generators from database:", err);
  }

  return (
    <GeneratorsView
      initialGenerators={initialGenerators}
      orderHistoryByGeneratorId={orderHistoryByGeneratorId}
      userRole={session.role}
    />
  );
}
