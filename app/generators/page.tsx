import { type Generator } from "@/lib/db/schema";
import { GeneratorsView } from "@/components/generators/generators-view";
import { getCachedGeneratorsWithLocations } from "@/lib/data-cache";

export const dynamic = "force-dynamic";

export default async function GeneratorsPage() {
  let initialGenerators: Generator[] = [];
  try {
    initialGenerators = await getCachedGeneratorsWithLocations();
  } catch (err) {
    console.error("Error loading generators from database:", err);
  }

  return <GeneratorsView initialGenerators={initialGenerators} />;
}
