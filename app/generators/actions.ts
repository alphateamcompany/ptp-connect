"use server";

import { db } from "@/lib/db";
import { generators } from "@/lib/db/schema";
import { desc, asc, ilike, or, eq, and, sql, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  getLiveLocationsByGenerator,
  attachLiveLocationToGenerator,
} from "@/lib/sync-generators";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";
import { getCachedGeneratorsWithLocations } from "@/lib/data-cache";
import { requireActionSession } from "@/lib/session";

export interface CreateGeneratorInput {
  generatorId: string;
  assetId?: string;
  name: string;
  brand?: string;
  model: string;
  capacityKva: number | string;
  manufacturingYear?: string;
  engineMake?: string;
  engineNumber?: string;
  alternatorMake?: string;
  alternatorNumber?: string;
  controllerType?: string;
  serialNumber?: string;
  fuelTankLiters?: number;
  purchaseDate?: string;
  purchaseCost?: number | string;
  currentHours?: number;
  location?: string;
  driveLink?: string;
  status: string;
  buyingPersonName?: string;
  buyingPersonPhone?: string;
  sellingPersonName?: string;
  sellingPersonPhone?: string;
  notes?: string;
}

export async function getGenerators(search?: string, status?: string) {
  try {
    const auth = await requireActionSession();
    if (auth.error) {
      return { success: false, error: auth.error, data: [] };
    }
    if ((!search || search.trim() === "") && (!status || status === "All Status" || status === "all")) {
      const data = await getCachedGeneratorsWithLocations();
      return { success: true, data };
    }

    const conditions = [];

    if (search && search.trim() !== "") {
      const q = `%${search.trim()}%`;
      conditions.push(
        or(
          ilike(generators.generatorId, q),
          ilike(generators.assetId, q),
          ilike(generators.name, q),
          ilike(generators.brand, q),
          ilike(generators.model, q),
          ilike(generators.location, q),
          ilike(generators.engineMake, q),
          ilike(generators.alternatorMake, q),
          ilike(generators.buyingPersonName, q),
          ilike(generators.buyingPersonPhone, q),
          ilike(generators.sellingPersonName, q),
          ilike(generators.sellingPersonPhone, q),
          ilike(generators.notes, q)
        )
      );
    }

    if (status && status !== "All Status" && status !== "all") {
      conditions.push(eq(generators.status, status));
    }

    let query = db.select().from(generators);
    if (conditions.length === 1) {
      // @ts-expect-error drizzle where condition typing
      query = query.where(conditions[0]);
    } else if (conditions.length > 1) {
      // @ts-expect-error drizzle where condition typing
      query = query.where(and(...conditions));
    }

    const [liveMap, items] = await Promise.all([
      getLiveLocationsByGenerator(),
      query.orderBy(asc(generators.generatorId), asc(generators.id)),
    ]);
    const dataWithLocations = items.map((g) => attachLiveLocationToGenerator(g, liveMap));
    return { success: true, data: dataWithLocations };
  } catch (error) {
    console.error("Failed to fetch generators:", error);
    return { success: false, error: (error as Error).message, data: [] };
  }
}

export async function createGenerator(data: CreateGeneratorInput) {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    if (!data.generatorId?.trim()) {
      return { success: false, error: "Generator ID is required" };
    }
    if (!data.name?.trim()) {
      return { success: false, error: "Generator Name is required" };
    }
    if (!data.model?.trim()) {
      return { success: false, error: "Model is required" };
    }
    if (data.capacityKva === undefined || isNaN(Number(data.capacityKva))) {
      return { success: false, error: "Valid capacity (kVA) is required" };
    }

    const trimmedAssetId = data.assetId?.trim() || null;
    if (trimmedAssetId) {
      const duplicates = await db
        .select({ id: generators.id, generatorId: generators.generatorId, name: generators.name })
        .from(generators)
        .where(sql`lower(trim(${generators.assetId})) = lower(trim(${trimmedAssetId}))`);

      if (duplicates.length > 0) {
        return {
          success: false,
          error: `Assert ID "${trimmedAssetId}" is already assigned to generator ${duplicates[0].generatorId} (${duplicates[0].name}). Please use a unique Assert ID.`,
        };
      }
    }

    const newGen = await db
      .insert(generators)
      .values({
        generatorId: data.generatorId.trim(),
        assetId: trimmedAssetId,
        name: data.name.trim(),
        brand: data.brand?.trim() || data.name.trim() || null,
        model: data.model.trim(),
        capacityKva: String(data.capacityKva),
        manufacturingYear: data.manufacturingYear?.trim() || null,
        engineMake: data.engineMake?.trim() || null,
        engineNumber: data.engineNumber?.trim() || null,
        alternatorMake: data.alternatorMake?.trim() || null,
        alternatorNumber: data.alternatorNumber?.trim() || null,
        controllerType: data.controllerType?.trim() || null,
        serialNumber: data.serialNumber?.trim() || null,
        fuelTankLiters: data.fuelTankLiters ? Number(data.fuelTankLiters) : null,
        purchaseDate: data.purchaseDate?.trim() || null,
        purchaseCost: data.purchaseCost ? String(data.purchaseCost) : null,
        currentHours: data.currentHours ? Number(data.currentHours) : 0,
        location: data.location?.trim() || null,
        driveLink: data.driveLink?.trim() || null,
        status: data.status?.trim() || "Available",
        buyingPersonName: data.buyingPersonName?.trim() || null,
        buyingPersonPhone: data.buyingPersonPhone?.trim() || null,
        sellingPersonName: data.sellingPersonName?.trim() || null,
        sellingPersonPhone: data.sellingPersonPhone?.trim() || null,
        notes: data.notes?.trim() || null,
      })
      .returning();

    invalidateTags(CACHE_TAGS.generators);
    revalidatePath("/generators");
    revalidatePath("/rentals");
    revalidatePath("/");

    const liveMap = await getLiveLocationsByGenerator();
    const withLocation = attachLiveLocationToGenerator(newGen[0], liveMap);
    return { success: true, data: withLocation };
  } catch (error) {
    console.error("Failed to create generator:", error);
    const msg = (error as Error).message;
    if (msg.includes("unique constraint") || msg.includes("generator_id")) {
      return {
        success: false,
        error: `Generator ID "${data.generatorId}" is already in use. Please use a unique ID.`,
      };
    }
    if (msg.includes("asset_id")) {
      return {
        success: false,
        error: `Assert ID is already in use. Please use a unique Assert ID.`,
      };
    }
    return { success: false, error: msg };
  }
}

export async function deleteGenerator(id: number) {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    await db.delete(generators).where(eq(generators.id, id));
    invalidateTags(CACHE_TAGS.generators);
    revalidatePath("/generators");
    revalidatePath("/rentals");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete generator:", error);
    return { success: false, error: (error as Error).message };
  }
}

export async function updateGenerator(
  id: number,
  data: Partial<CreateGeneratorInput>
) {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    const updateValues: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (data.generatorId !== undefined) {
      const trimmedGenId = data.generatorId.trim();
      if (!trimmedGenId) {
        return { success: false, error: "Generator ID cannot be empty" };
      }
      const duplicateGenId = await db
        .select({ id: generators.id, generatorId: generators.generatorId })
        .from(generators)
        .where(
          and(
            sql`lower(trim(${generators.generatorId})) = lower(trim(${trimmedGenId}))`,
            ne(generators.id, id)
          )
        );
      if (duplicateGenId.length > 0) {
        return {
          success: false,
          error: `Generator ID "${trimmedGenId}" is already in use. Please use a unique ID.`,
        };
      }
      updateValues.generatorId = trimmedGenId;
    }

    if (data.assetId !== undefined) {
      const trimmedAssetId = data.assetId.trim() || null;
      if (trimmedAssetId) {
        // Enforce uniqueness across other generators
        const duplicates = await db
          .select({ id: generators.id, generatorId: generators.generatorId, name: generators.name })
          .from(generators)
          .where(
            and(
              sql`lower(trim(${generators.assetId})) = lower(trim(${trimmedAssetId}))`,
              ne(generators.id, id)
            )
          );

        if (duplicates.length > 0) {
          return {
            success: false,
            error: `Assert ID "${trimmedAssetId}" is already assigned to generator ${duplicates[0].generatorId} (${duplicates[0].name}). Please use a unique Assert ID.`,
          };
        }
        updateValues.assetId = trimmedAssetId;
      } else {
        updateValues.assetId = null;
      }
    }
    if (data.name !== undefined) {
      updateValues.name = data.name.trim();
      if (data.brand === undefined) updateValues.brand = data.name.trim();
    }
    if (data.brand !== undefined) updateValues.brand = data.brand.trim() || null;
    if (data.model !== undefined) updateValues.model = data.model.trim();
    if (data.capacityKva !== undefined) updateValues.capacityKva = String(data.capacityKva);
    if (data.manufacturingYear !== undefined) updateValues.manufacturingYear = data.manufacturingYear.trim() || null;
    if (data.engineMake !== undefined) updateValues.engineMake = data.engineMake.trim() || null;
    if (data.engineNumber !== undefined) updateValues.engineNumber = data.engineNumber.trim() || null;
    if (data.alternatorMake !== undefined) updateValues.alternatorMake = data.alternatorMake.trim() || null;
    if (data.alternatorNumber !== undefined) updateValues.alternatorNumber = data.alternatorNumber.trim() || null;
    if (data.controllerType !== undefined) updateValues.controllerType = data.controllerType.trim() || null;
    if (data.serialNumber !== undefined) updateValues.serialNumber = data.serialNumber.trim() || null;
    if (data.fuelTankLiters !== undefined) {
      updateValues.fuelTankLiters = data.fuelTankLiters ? Number(data.fuelTankLiters) : null;
    }
    if (data.purchaseDate !== undefined) updateValues.purchaseDate = data.purchaseDate.trim() || null;
    if (data.purchaseCost !== undefined) {
      updateValues.purchaseCost = data.purchaseCost ? String(data.purchaseCost) : null;
    }
    if (data.currentHours !== undefined) updateValues.currentHours = Number(data.currentHours);
    if (data.location !== undefined) updateValues.location = data.location.trim() || null;
    if (data.driveLink !== undefined) updateValues.driveLink = data.driveLink.trim() || null;
    if (data.status !== undefined) updateValues.status = data.status.trim() || "Available";
    if (data.buyingPersonName !== undefined) {
      updateValues.buyingPersonName = data.buyingPersonName.trim() || null;
    }
    if (data.buyingPersonPhone !== undefined) {
      updateValues.buyingPersonPhone = data.buyingPersonPhone.trim() || null;
    }
    if (data.sellingPersonName !== undefined) {
      updateValues.sellingPersonName = data.sellingPersonName.trim() || null;
    }
    if (data.sellingPersonPhone !== undefined) {
      updateValues.sellingPersonPhone = data.sellingPersonPhone.trim() || null;
    }
    if (data.notes !== undefined) {
      updateValues.notes = data.notes.trim() || null;
    }

    const updated = await db
      .update(generators)
      .set(updateValues)
      .where(eq(generators.id, id))
      .returning();

    invalidateTags(CACHE_TAGS.generators);
    revalidatePath("/generators");
    revalidatePath("/rentals");
    revalidatePath("/");

    const liveMap = await getLiveLocationsByGenerator();
    const withLocation = attachLiveLocationToGenerator(updated[0], liveMap);
    return { success: true, data: withLocation };
  } catch (error) {
    console.error("Failed to update generator:", error);
    const msg = (error as Error).message;
    if (msg.includes("unique constraint") || msg.includes("generator_id")) {
      return {
        success: false,
        error: `Generator ID "${data.generatorId}" is already in use. Please use a unique ID.`,
      };
    }
    if (msg.includes("asset_id")) {
      return {
        success: false,
        error: `Assert ID is already in use. Please use a unique Assert ID.`,
      };
    }
    return { success: false, error: msg };
  }
}

export async function getNextSuggestedGeneratorId() {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return "GEN-0001";
    }
    const list = await db
      .select({ generatorId: generators.generatorId })
      .from(generators);

    let maxNum = 0;
    for (const item of list) {
      const match = item.generatorId.match(/GEN-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
    const nextNum = String(maxNum + 1).padStart(4, "0");
    return `GEN-${nextNum}`;
  } catch {
    return "GEN-0001";
  }
}
