export const BILLING_COMPANIES = ["PTPDS", "PTPS", "RG"] as const;

export type BillingCompany = (typeof BILLING_COMPANIES)[number];

/**
 * Returns the canonical billing company name if the value matches one of the
 * allowed own entities (case-insensitively), or null otherwise.
 */
export function normalizeBillingCompany(
  value: string | null | undefined
): BillingCompany | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const match = BILLING_COMPANIES.find(
    (company) => company.toLowerCase() === trimmed.toLowerCase()
  );
  return match ?? null;
}

export interface RentalTotals {
  diffDays: number;
  durationText: string;
  rentalCharge: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
  dailyRate: number;
  transportCharges: number;
}

function parseYMD(dateStr: string): Date | null {
  if (!dateStr) return null;
  const s = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(s)) {
    const parts = s.split(/[-/]/).map(Number);
    return new Date(parts[2], parts[1] - 1, parts[0]);
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Returns the Indian Financial Year (Apr 1 – Mar 31) in "YYYY-YY" format (e.g., "2025-26")
 * for a given date string or Date object, falling back to the current date.
 */
export function getFinancialYear(dateInput?: string | Date | null): string {
  let d: Date | null = null;
  if (dateInput instanceof Date) {
    d = isNaN(dateInput.getTime()) ? null : dateInput;
  } else if (typeof dateInput === "string" && dateInput.trim()) {
    d = parseYMD(dateInput);
  }
  if (!d) d = new Date();

  const year = d.getFullYear();
  const month = d.getMonth(); // 0-indexed: Jan=0, Mar=2, Apr=3
  const startYear = month >= 3 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}-${endShort}`;
}

/**
 * Converts a canonical FY like "2025-26" into short prefix form "25-26".
 */
export function getShortFinancialYear(fy: string): string {
  const match = fy.match(/^(\d{4})-(\d{2})$/);
  if (!match) return fy;
  return `${match[1].slice(2)}-${match[2]}`;
}

/**
 * Extracts and normalizes a Financial Year ("YYYY-YY") from an orderNumber prefix
 * such as "24-25/RO-0001" or "2024-25/RO-0001". Returns null if unprefixed.
 */
export function parseOrderFinancialYear(orderNumber?: string | null): string | null {
  if (!orderNumber) return null;
  const match = orderNumber.trim().match(/^(?:FY[-\s]?)?(\d{2,4})[-/](\d{2})(?=\/)/i);
  if (!match) return null;
  const startYear = match[1].length === 2 ? `20${match[1]}` : match[1];
  const expectedEnd = String((Number(startYear) + 1) % 100).padStart(2, "0");
  if (match[2] !== expectedEnd) return null;
  return `${startYear}-${match[2]}`;
}

/**
 * Resolves the Financial Year ("YYYY-YY") an order belongs to:
 * prefers an explicit FY prefix on orderNumber, then startDate, then createdAt.
 */
export function getOrderFinancialYear(order: {
  orderNumber?: string | null;
  startDate?: string | null;
  createdAt?: string | Date | null;
}): string {
  const fromPrefix = parseOrderFinancialYear(order.orderNumber);
  if (fromPrefix) return fromPrefix;
  if (order.startDate && parseYMD(order.startDate)) {
    return getFinancialYear(order.startDate);
  }
  if (order.createdAt) {
    return getFinancialYear(order.createdAt);
  }
  return getFinancialYear();
}

/**
 * Returns { from: "YYYY-04-01", to: "YYYY+1-03-31" } for a canonical FY like "2024-25".
 */
export function getFinancialYearDateRange(fy: string): { from: string; to: string } | null {
  const match = fy.match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const startYear = Number(match[1]);
  return {
    from: `${startYear}-04-01`,
    to: `${startYear + 1}-03-31`,
  };
}

/**
 * Prefixes an orderNumber with its short FY ("24-25/RO-0001") if not already FY-prefixed.
 */
export function formatOrderNumberWithFY(orderNumber: string, fy: string): string {
  const trimmed = orderNumber.trim();
  if (!trimmed) return "";
  const shortFy = getShortFinancialYear(fy);
  if (parseOrderFinancialYear(trimmed)) {
    return trimmed.replace(/^(?:FY[-\s]?)?\d{2,4}[-/]\d{2}\//i, `${shortFy}/`);
  }
  return `${shortFy}/${trimmed}`;
}

function getMonthsAndExtraDays(start: Date, end: Date): { months: number; remainingDays: number } {
  let months = 0;
  let curr = new Date(start.getFullYear(), start.getMonth(), start.getDate());

  while (true) {
    const nextMonthDate = new Date(curr.getFullYear(), curr.getMonth() + 1, curr.getDate());
    const cycleEnd = new Date(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), nextMonthDate.getDate() - 1);

    if (curr.getDate() === 1) {
      // If cycle starts on the 1st, a full month ends on the last day of current month
      const lastDayOfCurrMonth = new Date(curr.getFullYear(), curr.getMonth() + 1, 0);
      if (lastDayOfCurrMonth <= end) {
        months++;
        curr = new Date(curr.getFullYear(), curr.getMonth() + 1, 1);
        continue;
      } else {
        break;
      }
    } else {
      if (cycleEnd <= end) {
        months++;
        curr = nextMonthDate;
        continue;
      } else {
        break;
      }
    }
  }

  const oneDayMs = 24 * 60 * 60 * 1000;
  const remainingDays = curr <= end ? Math.round((end.getTime() - curr.getTime()) / oneDayMs) + 1 : 0;
  return { months, remainingDays };
}

export function calculateRentalTotals(
  startDateStr: string,
  endDateStr: string,
  dailyRateInput: number | string,
  transportChargesInput: number | string = 0,
  rentalType: string = "Monthly",
  gstRateInput: number | string = 18
): RentalTotals {
  const rate = Number(dailyRateInput) || 0;
  const transportCharges = Number(transportChargesInput) || 0;
  const gstRate =
    gstRateInput !== undefined && gstRateInput !== "" && !isNaN(Number(gstRateInput))
      ? Math.max(0, Number(gstRateInput))
      : 18;

  const start = parseYMD(startDateStr);
  const end = parseYMD(endDateStr);

  let inclusiveDays = 1;
  let rentalCharge = 0;
  let durationText = "1 day";

  if (start && end && end >= start) {
    const oneDayMs = 24 * 60 * 60 * 1000;
    const startMid = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
    const endMid = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
    inclusiveDays = Math.max(1, Math.round((endMid - startMid) / oneDayMs) + 1);

    const normalizedType = (rentalType || "Monthly").trim().toLowerCase();

    if (normalizedType === "monthly") {
      const { months, remainingDays } = getMonthsAndExtraDays(start, end);

      if (months > 0) {
        rentalCharge = Math.round(months * rate + (remainingDays / 30) * rate);
        if (remainingDays > 0) {
          durationText = `${months} Mo + ${remainingDays} Day${remainingDays > 1 ? "s" : ""} (${inclusiveDays} days)`;
        } else {
          durationText = `${months} Month${months > 1 ? "s" : ""} (${inclusiveDays} days)`;
        }
      } else {
        // Less than 1 full month:
        // If approx full month (28 to 31 days), treat as 1 month
        if (inclusiveDays >= 28 && inclusiveDays <= 31) {
          rentalCharge = Math.round(rate);
          durationText = `1 Month (${inclusiveDays} days)`;
        } else {
          rentalCharge = Math.round((inclusiveDays / 30) * rate);
          durationText = `${inclusiveDays} day${inclusiveDays > 1 ? "s" : ""}`;
        }
      }
    } else if (normalizedType === "weekly") {
      const fullWeeks = Math.floor(inclusiveDays / 7);
      const remainingDays = inclusiveDays % 7;
      rentalCharge = Math.round(fullWeeks * rate + (remainingDays / 7) * rate);

      if (fullWeeks > 0) {
        if (remainingDays > 0) {
          durationText = `${fullWeeks} Wk + ${remainingDays} Day${remainingDays > 1 ? "s" : ""} (${inclusiveDays} days)`;
        } else {
          durationText = `${fullWeeks} Week${fullWeeks > 1 ? "s" : ""} (${inclusiveDays} days)`;
        }
      } else {
        durationText = `${inclusiveDays} day${inclusiveDays > 1 ? "s" : ""}`;
      }
    } else {
      // Daily
      rentalCharge = Math.round(inclusiveDays * rate);
      durationText = `${inclusiveDays} day${inclusiveDays > 1 ? "s" : ""}`;
    }
  } else {
    rentalCharge = Math.round(rate);
    durationText = "1 day";
  }

  const gstAmount = Math.round(rentalCharge * (gstRate / 100));
  const totalAmount = rentalCharge + gstAmount + transportCharges;

  return {
    diffDays: inclusiveDays,
    durationText,
    rentalCharge,
    gstRate,
    gstAmount,
    totalAmount,
    dailyRate: rate,
    transportCharges,
  };
}
