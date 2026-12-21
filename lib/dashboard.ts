import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  customers,
  dispatches,
  invoices,
  maintenanceRecords,
  rentalOrders,
} from "@/lib/db/schema";
import { getCachedGeneratorsWithLocations } from "@/lib/data-cache";

export interface DashboardGeneratorRow {
  id: number;
  generatorId: string;
  name: string;
  capacityKva: string;
  status: string;
  currentHours: number;
  location: string;
  isSold: boolean;
}

export interface DashboardRevenueRecord {
  amount: number;
  date: string; // YYYY-MM-DD
  location: string;
}

export interface DashboardDispatchRow {
  id: number;
  orderNumber: string;
  dispatchDate: string; // raw string
  dispatchTimestamp: number | null;
  customerName: string;
  siteLocation: string;
  generatorLabel: string;
  duration: string;
  status: "Dispatch Today" | "Scheduled" | "Pending" | "Dispatched";
  isUpcoming7Days: boolean;
}

export interface DashboardServiceAlertRow {
  generatorId: number;
  code: string;
  capacityLabel: string;
  currentHours: number;
  nextServiceHours: number | null;
  hoursRemaining: number | null;
  location: string;
  status: "Overdue" | "Due Soon" | "Under Maintenance" | "Scheduled" | "Needs Review";
  detail?: string;
}

export interface DashboardOutstandingRow {
  amount: number;
  customerKey: string;
  location: string;
}

export interface DashboardOrderStatRow {
  id: number;
  status: string;
  location: string;
}

export interface DashboardPayload {
  generatedAtIso: string;
  locations: string[];
  revenueSource: "invoices" | "rental_orders";
  outstandingSource: "invoices" | "customers";
  generators: DashboardGeneratorRow[];
  orders: DashboardOrderStatRow[];
  revenueRecords: DashboardRevenueRecord[];
  outstandingRecords: DashboardOutstandingRow[];
  dispatches: DashboardDispatchRow[];
  serviceAlerts: DashboardServiceAlertRow[];
}

const DEFAULT_SERVICE_INTERVAL_HOURS = 3000;
const DUE_SOON_THRESHOLD_HOURS = 100;

export function parseFlexibleDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr || !dateStr.trim()) return null;
  const trimmed = dateStr.trim();

  // YYYY-MM-DD
  const ymd = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (ymd) {
    const d = new Date(
      parseInt(ymd[1], 10),
      parseInt(ymd[2], 10) - 1,
      parseInt(ymd[3], 10)
    );
    return isNaN(d.getTime()) ? null : d;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmy = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const d = new Date(
      parseInt(dmy[3], 10),
      parseInt(dmy[2], 10) - 1,
      parseInt(dmy[1], 10)
    );
    return isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatDurationLabel(
  startDateStr: string | null | undefined,
  endDateStr: string | null | undefined,
  rentalType: string | null | undefined
): string {
  const start = parseFlexibleDate(startDateStr);
  const end = parseFlexibleDate(endDateStr);
  if (start && end) {
    const diffDays = Math.round(
      (startOfDay(end).getTime() - startOfDay(start).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays >= 0) {
      const inclusiveDays = diffDays + 1;
      if (inclusiveDays >= 28 && inclusiveDays % 30 <= 3) {
        const months = Math.max(1, Math.round(inclusiveDays / 30));
        return `${months} ${months === 1 ? "Month" : "Months"}`;
      }
      if (inclusiveDays >= 360) {
        const months = Math.round(inclusiveDays / 30);
        return `${months} Months`;
      }
      if (inclusiveDays >= 7 && inclusiveDays % 7 === 0) {
        const weeks = inclusiveDays / 7;
        return `${weeks} ${weeks === 1 ? "Week" : "Weeks"}`;
      }
      return `${inclusiveDays} ${inclusiveDays === 1 ? "Day" : "Days"}`;
    }
  }
  return rentalType?.trim() || "—";
}

function formatKva(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const str = String(value).trim();
  if (!str) return "—";
  if (/kva/i.test(str)) return str;
  const num = Number(str);
  if (!isNaN(num)) {
    return `${Number.isInteger(num) ? num : num.toFixed(1)} kVA`;
  }
  return `${str} kVA`;
}

function normalizeLocation(value: string | null | undefined): string {
  return (value || "").trim();
}

export async function getDashboardData(): Promise<DashboardPayload> {
  const now = new Date();
  const todayStart = startOfDay(now).getTime();
  const sevenDaysEnd = todayStart + 7 * 24 * 60 * 60 * 1000 + (24 * 60 * 60 * 1000 - 1);

  const [genRows, orderRows, dispatchRows, maintRows, customerRows, invoiceRows] =
    await Promise.all([
      getCachedGeneratorsWithLocations().catch((err) => {
        console.error("Dashboard: failed to load generators:", err);
        return [];
      }),
      db
        .select()
        .from(rentalOrders)
        .orderBy(desc(rentalOrders.id))
        .catch((err) => {
          console.error("Dashboard: failed to load rental orders:", err);
          return [];
        }),
      db
        .select()
        .from(dispatches)
        .orderBy(desc(dispatches.id))
        .catch((err) => {
          console.error("Dashboard: failed to load dispatches:", err);
          return [];
        }),
      db
        .select()
        .from(maintenanceRecords)
        .orderBy(desc(maintenanceRecords.id))
        .catch((err) => {
          console.error("Dashboard: failed to load maintenance records:", err);
          return [];
        }),
      db
        .select()
        .from(customers)
        .catch((err) => {
          console.error("Dashboard: failed to load customers:", err);
          return [];
        }),
      db
        .select()
        .from(invoices)
        .catch((err) => {
          console.error("Dashboard: failed to load invoices:", err);
          return [];
        }),
    ]);

  // Index orders by id and orderNumber for joining dispatches and invoices
  const orderById = new Map(orderRows.map((o) => [o.id, o]));
  const orderByNumber = new Map(
    orderRows.map((o) => [o.orderNumber.trim().toLowerCase(), o])
  );

  // Generators
  const generators: DashboardGeneratorRow[] = genRows.map((g) => {
    const statusLower = (g.status || "").toLowerCase().trim();
    const isSold = statusLower === "sales" || statusLower === "sold";
    const loc = normalizeLocation(g.currentLocation || g.location);
    return {
      id: g.id,
      generatorId: g.generatorId,
      name: g.name,
      capacityKva: formatKva(g.capacityKva),
      status: (g.status || "Available").trim(),
      currentHours: g.currentHours || 0,
      location: loc,
      isSold,
    };
  });

  // Rental order stats
  const orders: DashboardOrderStatRow[] = orderRows.map((o) => ({
    id: o.id,
    status: (o.status || "").trim(),
    location: normalizeLocation(o.siteLocation),
  }));

  // Revenue records: prefer invoices if present, else fall back to rental orders
  const revenueSource: "invoices" | "rental_orders" =
    invoiceRows.length > 0 ? "invoices" : "rental_orders";

  const revenueRecords: DashboardRevenueRecord[] =
    revenueSource === "invoices"
      ? invoiceRows
          .map((inv) => {
            const parsed = parseFlexibleDate(inv.issueDate) ?? inv.createdAt;
            const linkedOrder =
              (inv.orderId ? orderById.get(inv.orderId) : undefined) ??
              (inv.orderNumber
                ? orderByNumber.get(inv.orderNumber.trim().toLowerCase())
                : undefined);
            return {
              amount: Number(inv.totalAmount) || 0,
              date: toIsoDate(parsed),
              location: normalizeLocation(linkedOrder?.siteLocation),
            };
          })
          .filter((r) => r.amount > 0)
      : orderRows
          .map((o) => {
            const parsed = parseFlexibleDate(o.startDate) ?? o.createdAt;
            return {
              amount: Number(o.totalAmount) || 0,
              date: toIsoDate(parsed),
              location: normalizeLocation(o.siteLocation),
            };
          })
          .filter((r) => r.amount > 0);

  // Outstanding balances: prefer invoices with balance > 0 if invoices exist, else customer outstanding
  const invoiceOutstanding = invoiceRows.filter((inv) => (Number(inv.balanceAmount) || 0) > 0);
  const outstandingSource: "invoices" | "customers" =
    invoiceRows.length > 0 ? "invoices" : "customers";

  const outstandingRecords: DashboardOutstandingRow[] =
    outstandingSource === "invoices"
      ? invoiceOutstanding.map((inv) => {
          const linkedOrder =
            (inv.orderId ? orderById.get(inv.orderId) : undefined) ??
            (inv.orderNumber
              ? orderByNumber.get(inv.orderNumber.trim().toLowerCase())
              : undefined);
          return {
            amount: Number(inv.balanceAmount) || 0,
            customerKey: inv.customerId
              ? `id:${inv.customerId}`
              : `name:${inv.customerName.trim().toLowerCase()}`,
            location: normalizeLocation(linkedOrder?.siteLocation),
          };
        })
      : customerRows
          .filter((c) => (Number(c.outstandingAmount) || 0) > 0)
          .map((c) => ({
            amount: Number(c.outstandingAmount) || 0,
            customerKey: `id:${c.id}`,
            location: normalizeLocation(c.siteAddress),
          }));

  // Dispatches joined with rental orders
  const mappedDispatches: DashboardDispatchRow[] = dispatchRows.map((d) => {
    const linkedOrder =
      (d.orderId ? orderById.get(d.orderId) : undefined) ??
      orderByNumber.get(d.orderNumber.trim().toLowerCase());
    const parsed = parseFlexibleDate(d.dispatchDate);
    const ts = parsed ? startOfDay(parsed).getTime() : null;
    const isToday = ts !== null && ts === todayStart;
    const isFuture7 = ts !== null && ts > todayStart && ts <= sevenDaysEnd;
    const isUpcoming7Days = isToday || isFuture7;

    let status: DashboardDispatchRow["status"] = "Dispatched";
    const orderStatus = (linkedOrder?.status || "").toLowerCase().trim();
    if (isToday) {
      status = "Dispatch Today";
    } else if (ts !== null && ts > todayStart) {
      status = orderStatus === "pending" ? "Pending" : "Scheduled";
    } else if (orderStatus === "pending") {
      status = "Pending";
    }

    return {
      id: d.id,
      orderNumber: d.orderNumber,
      dispatchDate: d.dispatchDate,
      dispatchTimestamp: ts,
      customerName: d.customerName,
      siteLocation: normalizeLocation(linkedOrder?.siteLocation) || "—",
      generatorLabel: linkedOrder?.generatorKva
        ? formatKva(linkedOrder.generatorKva)
        : d.generatorName,
      duration: formatDurationLabel(
        linkedOrder?.startDate,
        linkedOrder?.endDate,
        linkedOrder?.rentalType
      ),
      status,
      isUpcoming7Days,
    };
  });

  // Service alerts derived from generators + latest maintenance record nextServiceHours
  const latestMaintByGenId = new Map<number, (typeof maintRows)[number]>();
  const latestMaintByName = new Map<string, (typeof maintRows)[number]>();
  for (const m of maintRows) {
    if (m.generatorId && !latestMaintByGenId.has(m.generatorId)) {
      latestMaintByGenId.set(m.generatorId, m);
    }
    const nameKey = m.generatorName.trim().toLowerCase();
    if (nameKey && !latestMaintByName.has(nameKey)) {
      latestMaintByName.set(nameKey, m);
    }
  }

  const serviceAlerts: DashboardServiceAlertRow[] = [];
  for (const g of generators) {
    if (g.isSold) continue;

    const maint =
      latestMaintByGenId.get(g.id) ??
      latestMaintByName.get(g.name.trim().toLowerCase()) ??
      latestMaintByName.get(g.generatorId.trim().toLowerCase());
    const statusLower = g.status.toLowerCase();
    const isInMaintenance =
      statusLower.includes("maintenance") || statusLower === "breakdown";
    const hasLoggedTarget = Boolean(maint && maint.nextServiceHours > 0);

    // 1. Units actively under maintenance or broken down
    if (isInMaintenance) {
      const target =
        hasLoggedTarget &&
        maint &&
        maint.nextServiceHours > maint.hoursAtService
          ? maint.nextServiceHours
          : null;
      serviceAlerts.push({
        generatorId: g.id,
        code: g.generatorId,
        capacityLabel: g.capacityKva,
        currentHours: g.currentHours,
        nextServiceHours: target,
        hoursRemaining: target !== null ? target - g.currentHours : null,
        location: g.location,
        status: "Under Maintenance",
      });
      continue;
    }

    // 2. Units with a real logged nextServiceHours target
    if (hasLoggedTarget && maint) {
      // Guard against data-entry mismatch where target <= hours recorded at service
      // (e.g. entering an interval "300" instead of cumulative meter reading "5423").
      if (maint.hoursAtService > 0 && maint.nextServiceHours <= maint.hoursAtService) {
        serviceAlerts.push({
          generatorId: g.id,
          code: g.generatorId,
          capacityLabel: g.capacityKva,
          currentHours: g.currentHours,
          nextServiceHours: null,
          hoursRemaining: null,
          location: g.location,
          status: "Needs Review",
          detail: `Target (${maint.nextServiceHours}) ≤ service hrs (${maint.hoursAtService})`,
        });
        continue;
      }

      const nextHours = maint.nextServiceHours;
      const hoursRemaining = nextHours - g.currentHours;
      let status: DashboardServiceAlertRow["status"] = "Scheduled";
      if (hoursRemaining <= 0) {
        status = "Overdue";
      } else if (hoursRemaining <= DUE_SOON_THRESHOLD_HOURS) {
        status = "Due Soon";
      }

      serviceAlerts.push({
        generatorId: g.id,
        code: g.generatorId,
        capacityLabel: g.capacityKva,
        currentHours: g.currentHours,
        nextServiceHours: nextHours,
        hoursRemaining,
        location: g.location,
        status,
      });
      continue;
    }

    // 3. Units with no maintenance record only alert if they genuinely exceed 3,000 hrs
    if (g.currentHours >= DEFAULT_SERVICE_INTERVAL_HOURS) {
      serviceAlerts.push({
        generatorId: g.id,
        code: g.generatorId,
        capacityLabel: g.capacityKva,
        currentHours: g.currentHours,
        nextServiceHours: DEFAULT_SERVICE_INTERVAL_HOURS,
        hoursRemaining: DEFAULT_SERVICE_INTERVAL_HOURS - g.currentHours,
        location: g.location,
        status: "Overdue",
      });
    }
  }

  serviceAlerts.sort((a, b) => {
    const rank: Record<DashboardServiceAlertRow["status"], number> = {
      Overdue: 0,
      "Under Maintenance": 1,
      "Due Soon": 2,
      "Needs Review": 3,
      Scheduled: 4,
    };
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    const aRem = a.hoursRemaining ?? Number.POSITIVE_INFINITY;
    const bRem = b.hoursRemaining ?? Number.POSITIVE_INFINITY;
    return aRem - bRem;
  });

  // Unique locations for the header filter (ignore placeholder labels)
  const ignoredLocations = new Set([
    "",
    "—",
    "On Rent (Site Unspecified)",
    "Main Yard (Service)",
  ]);
  const locationSet = new Set<string>();
  for (const g of generators) {
    if (!g.isSold && g.location && !ignoredLocations.has(g.location)) {
      locationSet.add(g.location);
    }
  }
  for (const o of orders) {
    if (o.location && !ignoredLocations.has(o.location)) {
      locationSet.add(o.location);
    }
  }

  return {
    generatedAtIso: now.toISOString(),
    locations: Array.from(locationSet).sort((a, b) => a.localeCompare(b)),
    revenueSource,
    outstandingSource,
    generators,
    orders,
    revenueRecords,
    outstandingRecords,
    dispatches: mappedDispatches,
    serviceAlerts,
  };
}
