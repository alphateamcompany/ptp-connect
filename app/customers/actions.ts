"use server";

import { db } from "@/lib/db";
import { customers, type Customer, type AdditionalPerson } from "@/lib/db/schema";
import { asc, ilike, or, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";
import { getCachedCustomers } from "@/lib/data-cache";
import { requireActionSession } from "@/lib/session";

export interface CreateCustomerInput {
  customerName: string;
  companyName: string;
  gstNumber?: string;
  contactPerson?: string;
  primaryPersonRole?: string;
  phone?: string;
  additionalPersons?: AdditionalPerson[];
  email?: string;
  paymentTerms?: string;
  outstandingAmount?: number | string;
  billingAddress?: string;
  siteAddress?: string;
  notes?: string;
}

export async function getCustomers(search?: string) {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error, data: [] as Customer[] };
    }
    if (!search || search.trim() === "") {
      const items = await getCachedCustomers();
      return { success: true, data: items };
    }

    const q = `%${search.trim()}%`;
    const items = await db
      .select()
      .from(customers)
      .where(
        or(
          ilike(customers.companyName, q),
          ilike(customers.customerName, q),
          ilike(customers.contactPerson, q),
          ilike(customers.primaryPersonRole, q),
          ilike(customers.phone, q),
          ilike(customers.email, q),
          ilike(customers.gstNumber, q),
          ilike(customers.notes, q),
          sql`${customers.additionalPersons}::text ILIKE ${q}`
        )
      )
      .orderBy(asc(customers.id));
    return { success: true, data: items };
  } catch (error) {
    console.error("Failed to fetch customers from database:", error);
    return { success: false, error: (error as Error).message, data: [] as Customer[] };
  }
}

export async function createCustomer(data: CreateCustomerInput) {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    const customerName = data.customerName?.trim() || data.companyName?.trim();
    const companyName = data.companyName?.trim() || data.customerName?.trim();

    if (!customerName || !companyName) {
      return { success: false, error: "Customer Name and Company Name are required." };
    }

    const cleanPersons: AdditionalPerson[] = Array.isArray(data.additionalPersons)
      ? data.additionalPersons
          .map((p) => ({
            name: p.name?.trim() || "",
            role: p.role?.trim() || undefined,
            phone: p.phone?.trim() || undefined,
          }))
          .filter((p) => p.name || p.phone || p.role)
      : [];

    const newCustomer = await db
      .insert(customers)
      .values({
        customerName,
        companyName,
        gstNumber: data.gstNumber?.trim() || null,
        contactPerson: data.contactPerson?.trim() || null,
        primaryPersonRole: data.primaryPersonRole?.trim() || null,
        phone: data.phone?.trim() || null,
        additionalPersons: cleanPersons,
        email: data.email?.trim() || null,
        paymentTerms: data.paymentTerms?.trim() || "Cash",
        outstandingAmount:
          data.outstandingAmount !== undefined && data.outstandingAmount !== ""
            ? String(data.outstandingAmount)
            : "0",
        billingAddress: data.billingAddress?.trim() || null,
        siteAddress: data.siteAddress?.trim() || null,
        notes: data.notes?.trim() || null,
      })
      .returning();

    invalidateTags(CACHE_TAGS.customers);
    revalidatePath("/customers");
    revalidatePath("/rentals");
    revalidatePath("/");

    return { success: true, data: newCustomer[0] };
  } catch (error) {
    console.error("Failed to create customer:", error);
    return {
      success: false,
      error: (error as Error).message || "Failed to create customer in database",
    };
  }
}

export async function updateCustomer(
  id: number,
  data: Partial<CreateCustomerInput>
) {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    const updateValues: Partial<Customer> = {
      updatedAt: new Date(),
    };

    if (data.customerName !== undefined) {
      updateValues.customerName = data.customerName.trim();
    }
    if (data.companyName !== undefined) {
      updateValues.companyName = data.companyName.trim();
    }
    if (data.gstNumber !== undefined) {
      updateValues.gstNumber = data.gstNumber.trim().toUpperCase() || null;
    }
    if (data.contactPerson !== undefined) {
      updateValues.contactPerson = data.contactPerson.trim() || null;
    }
    if (data.primaryPersonRole !== undefined) {
      updateValues.primaryPersonRole = data.primaryPersonRole.trim() || null;
    }
    if (data.phone !== undefined) {
      updateValues.phone = data.phone.trim() || null;
    }
    if (data.additionalPersons !== undefined) {
      updateValues.additionalPersons = Array.isArray(data.additionalPersons)
        ? data.additionalPersons
            .map((p) => ({
              name: p.name?.trim() || "",
              role: p.role?.trim() || undefined,
              phone: p.phone?.trim() || undefined,
            }))
            .filter((p) => p.name || p.phone || p.role)
        : [];
    }
    if (data.email !== undefined) {
      updateValues.email = data.email.trim() || null;
    }
    if (data.paymentTerms !== undefined) {
      updateValues.paymentTerms = data.paymentTerms.trim() || "Cash";
    }
    if (data.outstandingAmount !== undefined) {
      updateValues.outstandingAmount =
        data.outstandingAmount !== "" ? String(data.outstandingAmount) : "0";
    }
    if (data.billingAddress !== undefined) {
      updateValues.billingAddress = data.billingAddress.trim() || null;
    }
    if (data.siteAddress !== undefined) {
      updateValues.siteAddress = data.siteAddress.trim() || null;
    }
    if (data.notes !== undefined) {
      updateValues.notes = data.notes.trim() || null;
    }

    const updated = await db
      .update(customers)
      .set(updateValues)
      .where(eq(customers.id, id))
      .returning();

    invalidateTags(CACHE_TAGS.customers);
    revalidatePath("/customers");
    revalidatePath("/rentals");
    revalidatePath("/");

    return { success: true, data: updated[0] };
  } catch (error) {
    console.error("Failed to update customer:", error);
    return {
      success: false,
      error: (error as Error).message || "Failed to update customer",
    };
  }
}

export async function deleteCustomer(id: number) {
  try {
    const auth = await requireActionSession(["admin", "manager"]);
    if (auth.error) {
      return { success: false, error: auth.error };
    }
    await db.delete(customers).where(eq(customers.id, id));
    invalidateTags(CACHE_TAGS.customers);
    revalidatePath("/customers");
    revalidatePath("/rentals");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete customer:", error);
    return {
      success: false,
      error: (error as Error).message || "Failed to delete customer",
    };
  }
}
