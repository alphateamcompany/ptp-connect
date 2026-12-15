"use client";

import React from "react";
import Link from "next/link";
import {
  ExternalLink,
  ArrowUpRight,
} from "lucide-react";
import { RentalOrder } from "@/lib/db/schema";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatOrderDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const trimmed = dateStr.trim();
  if (/^\d{2}\s+[A-Za-z]{3}\s+\d{4}$/.test(trimmed)) return trimmed;

  const ymd = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymd) {
    const year = parseInt(ymd[1], 10);
    const month = parseInt(ymd[2], 10) - 1;
    const day = parseInt(ymd[3], 10);
    if (month >= 0 && month < 12) {
      return `${String(day).padStart(2, "0")} ${MONTHS[month]} ${year}`;
    }
  }

  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return trimmed;
  return `${String(parsed.getDate()).padStart(2, "0")} ${MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function getHoursSummary(
  startHours?: string | null,
  closeHours?: string | null
): { label: string; delta: string | null } | null {
  const hasStart = startHours !== null && startHours !== undefined && String(startHours).trim() !== "";
  const hasClose = closeHours !== null && closeHours !== undefined && String(closeHours).trim() !== "";
  if (!hasStart && !hasClose) return null;

  const startStr = hasStart ? String(startHours).trim() : "—";
  const closeStr = hasClose ? String(closeHours).trim() : "—";
  let delta: string | null = null;

  if (hasStart && hasClose) {
    const s = Number(startHours);
    const c = Number(closeHours);
    if (!isNaN(s) && !isNaN(c) && c >= s) {
      const diff = Number((c - s).toFixed(2));
      delta = `${diff} hrs run`;
    }
  }

  return {
    label: `${startStr} – ${closeStr} hrs`,
    delta,
  };
}

export function OrderStatusBadge({ status }: { status?: string | null }) {
  const normalized = (status || "Active").trim().toLowerCase();
  const isCompleted = normalized === "completed";
  const isActive = normalized === "active";

  if (isCompleted) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        Completed
      </span>
    );
  }
  if (isActive) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
      {status}
    </span>
  );
}

function getUniqueSitesCount(orders: RentalOrder[]): number {
  const sites = new Set<string>();
  for (const order of orders) {
    const site = order.siteLocation?.trim().toLowerCase();
    if (site) sites.add(site);
  }
  return sites.size;
}

interface GeneratorOrderDropdownListProps {
  orders: RentalOrder[];
  generatorCode: string;
  onOpenFullHistory?: () => void;
}

/**
 * Compact inline dropdown table rendered beneath a generator row inside the Generators table.
 */
export function GeneratorOrderDropdownList({
  orders,
  generatorCode,
  onOpenFullHistory,
}: GeneratorOrderDropdownListProps) {
  const uniqueSitesCount = getUniqueSitesCount(orders);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-800">
            Order &amp; Usage Ledger — <span className="font-mono">{generatorCode}</span>
          </span>
          <span className="text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md tabular-nums">
            {orders.length} order{orders.length === 1 ? "" : "s"}
          </span>
          {uniqueSitesCount > 0 && (
            <span className="text-[11px] font-medium text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md tabular-nums">
              {uniqueSitesCount} site{uniqueSitesCount === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {onOpenFullHistory && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFullHistory();
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#083a60] hover:text-[#0c4a7e] hover:underline cursor-pointer"
          >
            <span>Open Full History</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="px-4 py-5 text-center text-xs text-slate-500">
          No rental orders recorded for this generator yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-2 px-4 whitespace-nowrap">Related Order</th>
                <th className="py-2 px-3">Where Used (Site)</th>
                <th className="py-2 px-3">Customer</th>
                <th className="py-2 px-3 whitespace-nowrap">Period</th>
                <th className="py-2 px-3 whitespace-nowrap hidden md:table-cell">Hours</th>
                <th className="py-2 px-4 text-right whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {orders.map((order) => {
                const hours = getHoursSummary(order.startHours, order.closeHours);
                return (
                  <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <Link
                        href={`/rentals?search=${encodeURIComponent(order.orderNumber)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-[#083a60] bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md transition-colors"
                        title={`View order ${order.orderNumber} in Rental Orders`}
                      >
                        <span>{order.orderNumber}</span>
                        <ExternalLink className="w-3 h-3 opacity-70" aria-hidden="true" />
                      </Link>
                      {order.billingCompany && (
                        <span className="ml-1.5 text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                          {order.billingCompany}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {order.siteLocation ? (
                        <span className="text-slate-900 font-medium max-w-[220px] truncate block" title={order.siteLocation}>
                          {order.siteLocation}
                        </span>
                      ) : (
                        <span className="text-slate-400">Site not specified</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-medium text-slate-700 max-w-[180px] truncate block" title={order.customerName}>
                        {order.customerName}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 tabular-nums">
                      {formatOrderDate(order.startDate)} – {formatOrderDate(order.endDate)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 font-mono tabular-nums hidden md:table-cell">
                      {hours ? (
                        <span>
                          {hours.label}
                          {hours.delta ? ` (${hours.delta})` : ""}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <OrderStatusBadge status={order.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface GeneratorOrderHistoryPanelProps {
  orders: RentalOrder[];
}

/**
 * Detailed order & site-usage history list rendered inside the Generator Details side panel tab.
 */
export function GeneratorOrderHistoryPanel({ orders }: GeneratorOrderHistoryPanelProps) {
  const activeCount = orders.filter((o) => o.status?.toLowerCase() === "active").length;
  const completedCount = orders.filter((o) => o.status?.toLowerCase() === "completed").length;
  const uniqueSitesCount = getUniqueSitesCount(orders);

  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-6 py-8 text-center">
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
          Deployment &amp; Billing Ledger
        </span>
        <h3 className="text-sm font-semibold text-slate-900">
          No Rental Order History Recorded
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
          This asset has not been assigned to any rental orders. Once dispatched, client assignments, site locations, and meter readings will be logged here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Ledger Summary */}
      <section
        aria-labelledby="order-history-summary-heading"
        className="bg-white rounded-xl border border-slate-200 overflow-hidden"
      >
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
          <span
            id="order-history-summary-heading"
            className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block"
          >
            Rental &amp; Deployment Ledger Summary
          </span>
        </div>

        <dl className="grid grid-cols-3 gap-px bg-slate-200">
          <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
            <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
              Total Orders
            </dt>
            <dd className="text-base font-semibold text-slate-900 tabular-nums">
              {orders.length}
            </dd>
          </div>
          <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
            <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
              Active / Completed
            </dt>
            <dd className="text-base font-semibold text-slate-900 tabular-nums">
              <span>{activeCount}</span>
              <span className="text-slate-300 mx-1">/</span>
              <span className="text-slate-600">{completedCount}</span>
            </dd>
          </div>
          <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
            <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
              Sites Deployed
            </dt>
            <dd className="text-base font-semibold text-slate-900 tabular-nums">
              {uniqueSitesCount}
            </dd>
          </div>
        </dl>
      </section>

      {/* Orders List */}
      <section aria-labelledby="order-history-records-heading" className="space-y-3">
        <h2
          id="order-history-records-heading"
          className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
        >
          Contract &amp; Site Allocation Records
        </h2>

        <div className="space-y-3">
          {orders.map((order) => {
            const hours = getHoursSummary(order.startHours, order.closeHours);
            const hasAuditFooter = Boolean(order.dcNumber || order.ewayBill || order.notes);

            return (
              <article
                key={order.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                {/* Card Header: Order # + Billing Entity + Type + Status */}
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/rentals?search=${encodeURIComponent(order.orderNumber)}`}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#083a60] bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md transition-colors"
                      title={`Open ${order.orderNumber} in Rental Orders`}
                    >
                      <span>{order.orderNumber}</span>
                      <ExternalLink className="w-3 h-3 opacity-70" aria-hidden="true" />
                    </Link>
                    {order.billingCompany && (
                      <span className="text-[11px] font-medium text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                        Billed: {order.billingCompany}
                      </span>
                    )}
                    {order.rentalType && (
                      <span className="text-[11px] font-medium text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                        {order.rentalType}
                      </span>
                    )}
                  </div>

                  <OrderStatusBadge status={order.status} />
                </div>

                {/* Structured Allocation & Meter Ledger */}
                <dl
                  className={`grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 text-xs ${
                    hasAuditFooter ? "border-b border-slate-200" : ""
                  }`}
                >
                  <div className="bg-white px-4 py-3">
                    <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Where Used (Site Location)
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {order.siteLocation?.trim() || (
                        <span className="text-slate-400 font-normal">Site not specified</span>
                      )}
                    </dd>
                  </div>

                  <div className="bg-white px-4 py-3">
                    <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Customer
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {order.customerName}
                    </dd>
                  </div>

                  <div className="bg-white px-4 py-3">
                    <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Rental Period
                    </dt>
                    <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                      {formatOrderDate(order.startDate)} – {formatOrderDate(order.endDate)}
                    </dd>
                  </div>

                  <div className="bg-white px-4 py-3">
                    <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Meter Reading (Hours)
                    </dt>
                    <dd className="mt-1 font-mono text-xs tabular-nums text-slate-900">
                      {hours ? (
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <span className="font-medium">{hours.label}</span>
                          {hours.delta && (
                            <span className="text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                              {hours.delta}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-sans font-normal">Not recorded</span>
                      )}
                    </dd>
                  </div>
                </dl>

                {/* Dispatch / Compliance References & Notes */}
                {hasAuditFooter && (
                  <div className="px-4 py-2.5 bg-white space-y-2 text-xs">
                    {(order.dcNumber || order.ewayBill) && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-600">
                        {order.dcNumber && <span>DC: {order.dcNumber}</span>}
                        {order.ewayBill && <span>E-Way: {order.ewayBill}</span>}
                      </div>
                    )}
                    {order.notes && (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {order.notes}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
