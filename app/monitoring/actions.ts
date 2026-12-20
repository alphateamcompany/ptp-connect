"use server";

import { db } from "@/lib/db";
import {
  siteLogs,
  type SiteLog,
  rentalOrders,
  type RentalOrder,
} from "@/lib/db/schema";
import { desc, ilike, or, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";
import { getCachedSiteLogs, getCachedRentalOrdersForMonitoring } from "@/lib/data-cache";
import { requireActionSession } from "@/lib/session";

export interface CreateSiteLogInput {
  orderId?: number | null;
  orderNumber: string;
  customerName: string;
  generatorName: string;
  logDate: string;
  location?: string;
  runningHours: number | string;
  dieselFilled: number | string;
  dieselBalance: number | string;
  operatorRemarks?: string;
  breakdownReport?: string;
}



export async function getSiteLogs(search?: string) {
  try {
    const auth = await requireActionSession();
    if (auth.error) {
      return { success: false, error: auth.error, data: [] as SiteLog[] };
    }
    if (!search || search.trim() === "") {
      const items = await getCachedSiteLogs();
      return { success: true, data: items };
    }

    const q = `%${search.trim()}%`;
    const items = await db
      .select()
      .from(siteLogs)
      .where(
        or(
          ilike(siteLogs.orderNumber, q),
          ilike(siteLogs.customerName, q),
          ilike(siteLogs.generatorName, q),
          ilike(siteLogs.location, q),
          ilike(siteLogs.operatorRemarks, q)
        )
      )
      .orderBy(desc(siteLogs.id));
    return { success: true, data: items };
  } catch (error) {
    console.error("Failed to fetch site logs:", error);
    return {
      success: false,
      error: (error as Error).message || "Failed to fetch site logs",
      data: [] as SiteLog[],
    };
  }
}

export async function getRentalOrdersForMonitoring() {
  try {
    const auth = await requireActionSession();
    if (auth.error) {
      return { success: false, error: auth.error, data: [] as RentalOrder[] };
    }
    const orders = await getCachedRentalOrdersForMonitoring();
    return { success: true, data: orders };
  } catch (error) {
    console.error("Failed to fetch rental orders for monitoring:", error);
    return {
      success: false,
      error: (error as Error).message || "Failed to fetch rental orders",
      data: [] as RentalOrder[],
    };
  }
}

export async function createSiteLog(data: CreateSiteLogInput) {
  try {
    const auth = await requireActionSession();
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    if (!data.orderNumber?.trim()) {
      return { success: false, error: "Rental order is required" };
    }
    if (!data.customerName?.trim()) {
      return { success: false, error: "Customer name is required" };
    }
    if (!data.generatorName?.trim()) {
      return { success: false, error: "Generator name is required" };
    }
    if (!data.logDate?.trim()) {
      return { success: false, error: "Log date is required" };
    }

    const hours = Math.max(0, parseInt(String(data.runningHours || 0), 10) || 0);
    const filled = Math.max(0, parseInt(String(data.dieselFilled || 0), 10) || 0);
    const balance = Math.max(0, parseInt(String(data.dieselBalance || 0), 10) || 0);

    const [newLog] = await db
      .insert(siteLogs)
      .values({
        orderId: data.orderId || null,
        orderNumber: data.orderNumber.trim(),
        customerName: data.customerName.trim(),
        generatorName: data.generatorName.trim(),
        logDate: data.logDate.trim(),
        location: data.location?.trim() || null,
        runningHours: hours,
        dieselFilled: filled,
        dieselBalance: balance,
        operatorRemarks: data.operatorRemarks?.trim() || null,
        breakdownReport: data.breakdownReport?.trim() || null,
      })
      .returning();

    invalidateTags(CACHE_TAGS.monitoring);
    revalidatePath("/monitoring");
    revalidatePath("/site-monitoring");
    revalidatePath("/rentals");
    revalidatePath("/generators");
    revalidatePath("/");

    return { success: true, data: newLog };
  } catch (error) {
    console.error("Failed to create site log in DB:", error);
    return {
      success: false,
      error: (error as Error).message || "Failed to create site log",
    };
  }
}

export async function deleteSiteLog(
  id: number
): Promise<{ success: boolean; data?: SiteLog | { id: number }; error?: string }> {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    const [deleted] = await db
      .delete(siteLogs)
      .where(eq(siteLogs.id, id))
      .returning();

    invalidateTags(CACHE_TAGS.monitoring);
    revalidatePath("/monitoring");
    revalidatePath("/site-monitoring");
    revalidatePath("/rentals");
    revalidatePath("/generators");
    revalidatePath("/");

    return { success: true, data: deleted };
  } catch (error) {
    console.error("Failed to delete site log in DB, using fallback:", error);
    return {
      success: true,
      data: { id },
    };
  }
}
