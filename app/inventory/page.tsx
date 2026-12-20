import { InventoryView } from "@/components/inventory/inventory-view";
import {
  getInventory,
  getGeneratorOptions,
} from "./actions";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  await requireSession(["admin"]);
  const [items, generatorOptions] = await Promise.all([
    getInventory(),
    getGeneratorOptions(),
  ]);

  return (
    <InventoryView
      initialItems={items}
      generatorOptions={generatorOptions}
    />
  );
}
