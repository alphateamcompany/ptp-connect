import { db } from "@/lib/db";
import { generators, rentalOrders, type Generator } from "@/lib/db/schema";
import { eq, sql, inArray, or, ilike, desc, asc } from "drizzle-orm";

/**
 * Checks whether the rental period for a given end date is over.
 * The end date is considered active throughout the entire end day (until 23:59:59.999).
 */
export function isRentalPeriodOver(endDateStr: string | null | undefined): boolean {
  if (!endDateStr || !endDateStr.trim()) return false;
  const trimmed = endDateStr.trim();

  // Try YYYY-MM-DD
  const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10) - 1;
    const day = parseInt(ymdMatch[3], 10);
    const endOfDay = new Date(year, month, day, 23, 59, 59, 999);
    return endOfDay.getTime() < Date.now();
  }

  // Try DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    const year = parseInt(dmyMatch[3], 10);
    const endOfDay = new Date(year, month, day, 23, 59, 59, 999);
    return endOfDay.getTime() < Date.now();
  }

  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    parsed.setHours(23, 59, 59, 999);
    return parsed.getTime() < Date.now();
  }

  return false;
}

/**
 * Checks whether the rental period has started.
 */
export function isRentalPeriodStarted(startDateStr: string | null | undefined): boolean {
  if (!startDateStr || !startDateStr.trim()) return true;
  const trimmed = startDateStr.trim();

  const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10) - 1;
    const day = parseInt(ymdMatch[3], 10);
    const startOfDay = new Date(year, month, day, 0, 0, 0, 0);
    return startOfDay.getTime() <= Date.now();
  }

  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    parsed.setHours(0, 0, 0, 0);
    return parsed.getTime() <= Date.now();
  }

  return true;
}

/**
 * Synchronizes generator status(es) based on current rental orders:
 * - If a generator has at least one Active, started rental order -> status becomes "On Rent"
 *   (stays "On Rent" even past endDate until the order is explicitly marked "Completed")
 * - If a generator has NO Active rental orders:
 *     - If currently "On Rent", status reverts to "Available"
 *     - If currently "Maintenance", "Breakdown", or "Sales", it remains untouched
 */
export async function syncGeneratorStatusesWithRentals(targetGeneratorId?: number) {
  try {
    // 1. Fetch active rental orders and target generator(s) in parallel
    let gensQuery = db.select({ id: generators.id, status: generators.status }).from(generators);
    if (targetGeneratorId) {
      // @ts-expect-error drizzle where typing
      gensQuery = gensQuery.where(eq(generators.id, targetGeneratorId));
    }

    const [allActiveOrders, allGens] = await Promise.all([
      db
        .select({
          id: rentalOrders.id,
          generatorId: rentalOrders.generatorId,
          generatorName: rentalOrders.generatorName,
          generatorKva: rentalOrders.generatorKva,
          startDate: rentalOrders.startDate,
        })
        .from(rentalOrders)
        .where(sql`LOWER(${rentalOrders.status}) = 'active'`),
      gensQuery,
    ]);

    const unlinkedActiveOrders = allActiveOrders.filter((o) => o.generatorId === null);
    const activeGenIdSet = new Set<number>();

    for (const order of allActiveOrders) {
      if (order.generatorId && isRentalPeriodStarted(order.startDate)) {
        activeGenIdSet.add(order.generatorId);
      }
    }

    if (unlinkedActiveOrders.length > 0) {
      for (const order of unlinkedActiveOrders) {
        if (!order.generatorName) continue;
        const trimmed = order.generatorName.trim();
        const parenMatch = trimmed.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        const baseName = (parenMatch ? parenMatch[1] : trimmed.split("(")[0]).trim();
        const modelHint = parenMatch ? parenMatch[2].trim().toLowerCase() : "";
        const kvaHint = order.generatorKva ? Number(order.generatorKva) : NaN;

        const candidates = await db
          .select({
            id: generators.id,
            name: generators.name,
            model: generators.model,
            capacityKva: generators.capacityKva,
          })
          .from(generators)
          .where(
            or(
              eq(generators.name, trimmed),
              eq(generators.generatorId, trimmed),
              eq(generators.name, baseName),
              ilike(generators.name, `%${baseName}%`)
            )
          );

        const matched =
          candidates.find(
            (g) =>
              modelHint &&
              g.model?.trim().toLowerCase() === modelHint &&
              (isNaN(kvaHint) || Number(g.capacityKva) === kvaHint)
          ) ||
          candidates.find(
            (g) => !isNaN(kvaHint) && Number(g.capacityKva) === kvaHint
          ) ||
          candidates[0];

        if (matched) {
          await db
            .update(rentalOrders)
            .set({ generatorId: matched.id, updatedAt: new Date() })
            .where(eq(rentalOrders.id, order.id));
          if (isRentalPeriodStarted(order.startDate)) {
            activeGenIdSet.add(matched.id);
          }
        }
      }
    }

    const toMarkOnRent: number[] = [];
    const toMarkAvailable: number[] = [];

    for (const gen of allGens) {
      const hasActiveRental = activeGenIdSet.has(gen.id);
      const currentStatus = (gen.status || "").trim();

      if (hasActiveRental) {
        if (currentStatus !== "On Rent") {
          toMarkOnRent.push(gen.id);
        }
      } else {
        // No active rental order
        // If it was "On Rent", it should revert to "Available"
        if (currentStatus === "On Rent") {
          toMarkAvailable.push(gen.id);
        }
      }
    }

    if (toMarkOnRent.length > 0) {
      await db
        .update(generators)
        .set({ status: "On Rent", updatedAt: new Date() })
        .where(inArray(generators.id, toMarkOnRent));
    }

    if (toMarkAvailable.length > 0) {
      await db
        .update(generators)
        .set({ status: "Available", updatedAt: new Date() })
        .where(inArray(generators.id, toMarkAvailable));
    }

    return {
      success: true,
      updatedOnRent: toMarkOnRent.length,
      updatedAvailable: toMarkAvailable.length,
      completedExpiredOrders: 0,
    };
  } catch (err) {
    console.error("Failed to sync generator statuses with rental orders:", err);
    return { success: false, error: (err as Error).message };
  }
}

export async function getLiveLocationsByGenerator(): Promise<Map<number, string>> {
  try {
    const activeOrders = await db
      .select({
        id: rentalOrders.id,
        generatorId: rentalOrders.generatorId,
        siteLocation: rentalOrders.siteLocation,
        startDate: rentalOrders.startDate,
      })
      .from(rentalOrders)
      .where(
        sql`LOWER(${rentalOrders.status}) = 'active' AND ${rentalOrders.generatorId} IS NOT NULL`
      )
      .orderBy(desc(rentalOrders.id));

    const map = new Map<number, string>();
    for (const o of activeOrders) {
      if (
        o.generatorId &&
        !map.has(o.generatorId) &&
        o.siteLocation?.trim() &&
        isRentalPeriodStarted(o.startDate)
      ) {
        map.set(o.generatorId, o.siteLocation.trim());
      }
    }
    return map;
  } catch (err) {
    console.error("Failed to get live locations by generator:", err);
    return new Map();
  }
}

/**
 * Fetches generators and active rental orders in parallel, only triggering
 * status synchronization if an unlinked active order or status mismatch exists.
 */
export async function getGeneratorsWithLiveLocations(): Promise<Generator[]> {
  const fetchPair = () =>
    Promise.all([
      db
        .select()
        .from(generators)
        .orderBy(asc(generators.generatorId), asc(generators.id)),
      db
        .select({
          id: rentalOrders.id,
          generatorId: rentalOrders.generatorId,
          siteLocation: rentalOrders.siteLocation,
          startDate: rentalOrders.startDate,
        })
        .from(rentalOrders)
        .where(sql`LOWER(${rentalOrders.status}) = 'active'`)
        .orderBy(desc(rentalOrders.id)),
    ]);

  let [rows, activeOrders] = await fetchPair();

  const activeGenIds = new Set<number>();
  let hasUnlinkedActiveOrder = false;

  for (const o of activeOrders) {
    if (o.generatorId === null) {
      hasUnlinkedActiveOrder = true;
    } else if (isRentalPeriodStarted(o.startDate)) {
      activeGenIds.add(o.generatorId);
    }
  }

  const hasStatusMismatch = rows.some((g) => {
    const currentStatus = (g.status || "").trim();
    const shouldBeOnRent = activeGenIds.has(g.id);
    if (shouldBeOnRent) return currentStatus !== "On Rent";
    return currentStatus === "On Rent";
  });

  if (hasUnlinkedActiveOrder || hasStatusMismatch) {
    await syncGeneratorStatusesWithRentals();
    [rows, activeOrders] = await fetchPair();
  }

  const liveMap = new Map<number, string>();
  for (const o of activeOrders) {
    if (
      o.generatorId &&
      !liveMap.has(o.generatorId) &&
      o.siteLocation?.trim() &&
      isRentalPeriodStarted(o.startDate)
    ) {
      liveMap.set(o.generatorId, o.siteLocation.trim());
    }
  }

  return rows.map((g) => attachLiveLocationToGenerator(g, liveMap));
}

export function attachLiveLocationToGenerator<T extends { id: number; status?: string | null }>(
  gen: T,
  liveMap?: Map<number, string>
): T & { currentLocation: string | null } {
  const live = liveMap?.get(gen.id);
  const statusLower = (gen.status || "").toLowerCase().trim();
  let currentLocation: string | null = null;
  if (live) {
    currentLocation = live;
  } else if (statusLower === "on rent") {
    currentLocation = "On Rent (Site Unspecified)";
  } else if (statusLower === "sales" || statusLower === "sold") {
    currentLocation = null;
  } else if (statusLower.includes("maintenance")) {
    currentLocation = "Main Yard (Service)";
  } else {
    currentLocation = "Main Yard";
  }
  return {
    ...gen,
    currentLocation,
  };
}
