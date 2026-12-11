import { unstable_cache } from "next/cache";
import { asc, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { customers, generators, rentalOrders, siteLogs } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { getGeneratorsWithLiveLocations } from "@/lib/sync-generators";

export const getCachedGeneratorsWithLocations = unstable_cache(
  async () => getGeneratorsWithLiveLocations(),
  ["generators-with-locations"],
  {
    tags: [CACHE_TAGS.generators, CACHE_TAGS.rentals],
    revalidate: 60,
  }
);

export const getCachedCustomers = unstable_cache(
  async () => db.select().from(customers).orderBy(asc(customers.id)),
  ["customers-list"],
  {
    tags: [CACHE_TAGS.customers],
    revalidate: 60,
  }
);

export const getCachedRentalOrders = unstable_cache(
  async () => db.select().from(rentalOrders).orderBy(asc(rentalOrders.id)),
  ["rental-orders-list"],
  {
    tags: [CACHE_TAGS.rentals],
    revalidate: 60,
  }
);

export const getCachedRentalFormDataOptions = unstable_cache(
  async () => {
    const [customerList, generatorList] = await Promise.all([
      db.select().from(customers).orderBy(customers.companyName),
      db.select().from(generators).orderBy(generators.name),
    ]);
    return {
      customers: customerList,
      generators: generatorList,
    };
  },
  ["rental-form-options"],
  {
    tags: [CACHE_TAGS.customers, CACHE_TAGS.generators],
    revalidate: 60,
  }
);

export const getCachedSiteLogs = unstable_cache(
  async () => db.select().from(siteLogs).orderBy(desc(siteLogs.id)),
  ["site-logs-list"],
  {
    tags: [CACHE_TAGS.monitoring],
    revalidate: 60,
  }
);

export const getCachedRentalOrdersForMonitoring = unstable_cache(
  async () => db.select().from(rentalOrders).orderBy(desc(rentalOrders.id)),
  ["monitoring-rental-orders"],
  {
    tags: [CACHE_TAGS.rentals],
    revalidate: 60,
  }
);
