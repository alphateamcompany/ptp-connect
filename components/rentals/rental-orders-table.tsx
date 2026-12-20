"use client";

import React from "react";
import {
  Eye,
  Pencil,
  Trash2,
  ChevronDown,
  ArrowUpDown,
} from "lucide-react";
import { RentalOrder } from "@/lib/db/schema";

function extractKva(name?: string | null): string | null {
  if (!name) return null;
  const match = name.match(/(\d+(?:\.\d+)?)\s*kVA/i);
  return match ? match[1] : null;
}

interface RentalOrdersTableProps {
  orders: RentalOrder[];
  totalCount: number;
  onDeleteClick: (order: RentalOrder) => void;
  onViewDetails: (order: RentalOrder) => void;
  onEditClick: (order: RentalOrder) => void;
  sortBy?: string;
  onSortChange?: (newSort: string) => void;
  canManage?: boolean;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "—";
  if (/^\d{2}\s+[A-Za-z]{3}\s+\d{4}$/.test(dateStr)) return dateStr;

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;

  const day = String(date.getDate()).padStart(2, "0");
  const months = [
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
  return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

function getRateUnitShort(rentalType?: string | null): string {
  const type = rentalType?.trim().toLowerCase();
  if (type === "monthly") return "mo";
  if (type === "weekly") return "wk";
  return "day";
}

export function RentalOrdersTable({
  orders,
  totalCount,
  onDeleteClick,
  onViewDetails,
  onEditClick,
  sortBy,
  onSortChange,
  canManage = true,
}: RentalOrdersTableProps) {
  const handleDelete = (e: React.MouseEvent, order: RentalOrder) => {
    e.stopPropagation();
    onDeleteClick(order);
  };

  const handleHeaderSort = (field: "order" | "customer" | "total") => {
    if (!onSortChange) return;

    if (field === "order") {
      onSortChange(sortBy === "order_asc" ? "order_desc" : "order_asc");
    } else if (field === "customer") {
      onSortChange(sortBy === "customer_asc" ? "newest" : "customer_asc");
    } else if (field === "total") {
      onSortChange(sortBy === "total_desc" ? "total_asc" : "total_desc");
    }
  };

  const totalValue = orders.reduce(
    (acc, order) => acc + (Number(order.totalAmount) || 0),
    0
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Rental orders ledger"
        className="overflow-x-auto focus:outline-none"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-500 uppercase tracking-wider select-none">
              {/* Order # */}
              <th
                onClick={() => handleHeaderSort("order")}
                className="py-3.5 px-4 font-bold whitespace-nowrap cursor-pointer hover:text-slate-900 group"
              >
                <div className="inline-flex items-center gap-1.5">
                  <span>Order #</span>
                  {sortBy?.startsWith("order_") ? (
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#083a60] transition-transform ${
                        sortBy === "order_desc" ? "rotate-180" : ""
                      }`}
                    />
                  ) : (
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 opacity-60" />
                  )}
                </div>
              </th>

              {/* Customer */}
              <th
                onClick={() => handleHeaderSort("customer")}
                className="py-3.5 px-4 font-bold whitespace-nowrap cursor-pointer hover:text-slate-900 group"
              >
                <div className="inline-flex items-center gap-1.5">
                  <span>Customer</span>
                  {sortBy === "customer_asc" ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#083a60]" />
                  ) : (
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 opacity-60" />
                  )}
                </div>
              </th>

              {/* Site */}
              <th className="py-3.5 px-4 font-bold whitespace-nowrap">
                Site
              </th>

              {/* Generator */}
              <th className="py-3.5 px-4 font-bold whitespace-nowrap">
                Generator
              </th>

              {/* Rental Period */}
              <th className="py-3.5 px-4 font-bold whitespace-nowrap">
                Rental Period
              </th>

              {/* Rate */}
              <th className="py-3.5 px-4 font-bold whitespace-nowrap">
                Rate
              </th>

              {/* Status */}
              <th className="py-3.5 px-4 font-bold whitespace-nowrap text-center">
                Status
              </th>

              {/* Actions */}
              <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {orders.map((order) => {
              const isCompleted = order.status?.toLowerCase() === "completed";

              return (
                <tr
                  key={order.id}
                  onClick={() => onViewDetails(order)}
                  className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                >
                  {/* Order Number */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-mono font-semibold text-xs text-[#083a60] bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md inline-block whitespace-nowrap group-hover:border-slate-300 transition-colors tabular-nums">
                      {order.orderNumber}
                    </span>
                    {(order.dcNumber || order.ewayBill) && (
                      <div className="flex flex-col gap-0.5 mt-1 font-mono text-[10px] text-slate-500 tabular-nums">
                        {order.dcNumber && <span title={`DC: ${order.dcNumber}`}>DC: {order.dcNumber}</span>}
                        {order.ewayBill && <span title={`E-Way: ${order.ewayBill}`}>E-Way: {order.ewayBill}</span>}
                      </div>
                    )}
                  </td>

                  {/* Customer */}
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 text-sm max-w-[200px] truncate" title={order.customerName}>
                      {order.customerName}
                    </div>
                    {order.billingCompany && (
                      <div className="mt-0.5 truncate max-w-[200px]" title={`Billed by ${order.billingCompany}`}>
                        <span className="inline-flex items-center font-medium text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.2 rounded text-[10px]">
                          Billed by: {order.billingCompany}
                        </span>
                      </div>
                    )}
                  </td>

                  {/* Site */}
                  <td className="py-3.5 px-4">
                    {order.siteLocation ? (
                      <span className="text-xs font-medium text-slate-700 max-w-[180px] truncate block" title={order.siteLocation}>
                        {order.siteLocation}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </td>

                  {/* Generator */}
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-800 text-sm max-w-[200px] truncate" title={order.generatorName}>
                      {order.generatorName}
                    </div>
                    {(order.generatorKva || extractKva(order.generatorName)) && (
                      <div className="inline-flex items-center mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                        {order.generatorKva || extractKva(order.generatorName)} kVA
                      </div>
                    )}
                  </td>

                  {/* Rental Period */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="text-xs text-slate-700 font-medium tabular-nums">
                      {formatDate(order.startDate)} – {formatDate(order.endDate)}
                    </div>
                    {(order.startHours !== null && order.startHours !== undefined || order.closeHours !== null && order.closeHours !== undefined) && (
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5 tabular-nums">
                        Hrs: {order.startHours ?? "—"} – {order.closeHours ?? "—"}
                      </div>
                    )}
                  </td>

                  {/* Rate */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="text-xs font-semibold text-slate-800 tabular-nums">
                      {formatINR(order.dailyRate)}/{getRateUnitShort(order.rentalType)}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold tracking-tight border ${
                        isCompleted
                          ? "bg-slate-100 text-slate-700 border-slate-200"
                          : "bg-blue-50 text-blue-700 border-blue-200"
                      }`}
                    >
                      {isCompleted ? "Completed" : "Active"}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    <div
                      className="flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {/* View Details */}
                      <button
                        type="button"
                        onClick={() => onViewDetails(order)}
                        title="View Order Details"
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        aria-label={`View ${order.orderNumber}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Edit Order */}
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditClick(order)}
                            title="Edit Rental Order"
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            aria-label={`Edit ${order.orderNumber}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={(e) => handleDelete(e, order)}
                            title="Delete Order"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            aria-label={`Delete ${order.orderNumber}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Table Footer */}
      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 flex flex-wrap items-center justify-between gap-3 tabular-nums">
        <div className="flex items-center gap-3">
          <span>
            Showing <strong className="text-slate-800">{orders.length}</strong> of{" "}
            <strong className="text-slate-800">{totalCount}</strong> orders
          </span>
          <span className="text-slate-300">·</span>
          <span>
            Total Value:{" "}
            <strong className="text-[#083a60] font-semibold">
              {formatINR(totalValue)}
            </strong>
          </span>
        </div>
        <span className="text-[11px] text-slate-400 hidden sm:inline">
          PTP Connect · Rental Fleet Management
        </span>
      </div>
    </div>
  );
}
