"use client";

import React from "react";
import {
  Eye,
  Pencil,
  Trash2,
  ArrowUpDown,
  ChevronDown,
} from "lucide-react";
import { ReturnRecord } from "@/lib/db/schema";

interface ReturnTableProps {
  returns: ReturnRecord[];
  totalCount: number;
  onDeleteClick: (record: ReturnRecord) => void;
  onViewDetails: (record: ReturnRecord) => void;
  onEditClick: (record: ReturnRecord) => void;
  sortBy?: string;
  onSortChange?: (newSort: string) => void;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  if (/^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/.test(dateStr)) return dateStr;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split("/");
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    return `${day} ${months[parseInt(month, 10) - 1]} ${year}`;
  }
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = String(date.getDate()).padStart(2, "0");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function ReturnTable({
  returns,
  totalCount,
  onDeleteClick,
  onViewDetails,
  onEditClick,
  sortBy,
  onSortChange,
}: ReturnTableProps) {
  const handleHeaderSort = (field: "order" | "customer" | "startDate" | "closeDate") => {
    if (!onSortChange) return;
    if (field === "order") {
      onSortChange(sortBy === "order_desc" ? "order_asc" : "order_desc");
    } else if (field === "customer") {
      onSortChange(sortBy === "customer_asc" ? "order_desc" : "customer_asc");
    } else if (field === "startDate") {
      onSortChange(sortBy === "start_desc" ? "start_asc" : "start_desc");
    } else if (field === "closeDate") {
      onSortChange(sortBy === "date_desc" ? "date_asc" : "date_desc");
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Transport and return records"
        className="overflow-x-auto focus:outline-none"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-500 uppercase tracking-wider select-none">
              {/* Order & Equipment */}
              <th
                onClick={() => handleHeaderSort("order")}
                className="py-3 px-4 font-semibold whitespace-nowrap cursor-pointer hover:text-slate-900 group"
              >
                <div className="inline-flex items-center gap-1.5">
                  <span>Rental Order &amp; Generator</span>
                  {sortBy?.startsWith("order_") ? (
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#083a60] transition-transform ${
                        sortBy === "order_asc" ? "rotate-180" : ""
                      }`}
                    />
                  ) : (
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 opacity-60" />
                  )}
                </div>
              </th>

              {/* Customer & Site */}
              <th
                onClick={() => handleHeaderSort("customer")}
                className="py-3 px-4 font-semibold whitespace-nowrap cursor-pointer hover:text-slate-900 group"
              >
                <div className="inline-flex items-center gap-1.5">
                  <span>Customer &amp; Site</span>
                  {sortBy === "customer_asc" ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#083a60]" />
                  ) : (
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 opacity-60" />
                  )}
                </div>
              </th>

              {/* Dispatch (Start) */}
              <th
                onClick={() => handleHeaderSort("startDate")}
                className="py-3 px-4 font-semibold whitespace-nowrap cursor-pointer hover:text-slate-900 group"
              >
                <span>Dispatch (Start)</span>
              </th>

              {/* Return (Closing) */}
              <th
                onClick={() => handleHeaderSort("closeDate")}
                className="py-3 px-4 font-semibold whitespace-nowrap cursor-pointer hover:text-slate-900 group"
              >
                <span>Return (Closing)</span>
              </th>

              {/* Running Hours */}
              <th className="py-3 px-4 font-semibold whitespace-nowrap">
                Run Hours
              </th>

              {/* Status */}
              <th className="py-3 px-4 font-semibold whitespace-nowrap">
                Status
              </th>

              {/* Actions */}
              <th className="py-3 px-4 font-semibold whitespace-nowrap text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {returns.map((item) => {
              const runHours =
                item.closingHours && item.startingHours !== undefined && item.startingHours !== null
                  ? Math.max(0, item.closingHours - item.startingHours)
                  : 0;

              const isReturned = Boolean(
                item.closingDate ||
                (item.closingHours && item.closingHours > 0) ||
                item.status === "Returned"
              );

              return (
                <tr
                  key={item.id}
                  onClick={() => onViewDetails(item)}
                  className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                >
                  {/* Order & Generator */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-[#083a60] border border-slate-200 tabular-nums">
                      {item.orderNumber}
                    </span>
                    <div className="font-semibold text-slate-900 text-sm mt-1">
                      {item.generatorCode}
                    </div>
                    {item.generatorCapacity && (
                      <div className="text-xs text-slate-500 font-normal tabular-nums">
                        {item.generatorCapacity}
                      </div>
                    )}
                  </td>

                  {/* Customer & Site */}
                  <td className="py-3.5 px-4">
                    <div
                      className="font-semibold text-slate-900 text-sm max-w-[200px] truncate"
                      title={item.customerName}
                    >
                      {item.customerName}
                    </div>
                    <div
                      className="text-xs text-slate-500 max-w-[180px] truncate mt-0.5"
                      title={item.siteLocation}
                    >
                      {item.siteLocation || "—"}
                    </div>
                  </td>

                  {/* Dispatch (Start) */}
                  <td className="py-3.5 px-4">
                    <div className="space-y-0.5 text-xs tabular-nums">
                      <div className="text-slate-900 font-medium">
                        {formatDate(item.startDate)}
                      </div>
                      <div className="text-slate-600 font-mono">
                        {(item.startingHours ?? 0).toLocaleString()} hrs
                      </div>
                      {(item.driverName || item.vehicleNumber) && (
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          {item.driverName && <span>{item.driverName}</span>}
                          {item.driverName && item.vehicleNumber && <span>·</span>}
                          {item.vehicleNumber && (
                            <span className="font-mono text-slate-700 font-semibold">
                              {item.vehicleNumber}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Return (Closing) */}
                  <td className="py-3.5 px-4">
                    {isReturned ? (
                      <div className="space-y-0.5 text-xs tabular-nums">
                        <div className="text-slate-900 font-medium">
                          {formatDate(item.closingDate || item.returnDate)}
                        </div>
                        <div className="text-slate-800 font-mono font-semibold">
                          {(item.closingHours || 0).toLocaleString()} hrs
                        </div>
                        {(item.returnDriverName || item.returnVehicleNumber) && (
                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            {item.returnDriverName && <span>{item.returnDriverName}</span>}
                            {item.returnDriverName && item.returnVehicleNumber && <span>·</span>}
                            {item.returnVehicleNumber && (
                              <span className="font-mono text-slate-700 font-semibold">
                                {item.returnVehicleNumber}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-semibold inline-block">
                        Pending Return
                      </span>
                    )}
                  </td>

                  {/* Run Hours */}
                  <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                    {isReturned && runHours > 0 ? (
                      <span className="inline-flex items-center text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md font-mono">
                        {runHours.toLocaleString()} hrs
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {isReturned ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Returned
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        In Transit
                      </span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    <div
                      className="flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onViewDetails(item)}
                        title="View Transport Details"
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        aria-label={`View transport ${item.orderNumber}`}
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditClick(item)}
                        title="Edit Transport Record"
                        className="p-1.5 text-slate-400 hover:text-[#083a60] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        aria-label={`Edit transport ${item.orderNumber}`}
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteClick(item)}
                        title="Delete Record"
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        aria-label={`Delete transport ${item.orderNumber}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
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
            Showing <strong className="text-slate-800">{returns.length}</strong> of{" "}
            <strong className="text-slate-800">{totalCount}</strong> transport records
          </span>
        </div>
        <span className="text-[11px] text-slate-400 hidden sm:inline">
          PTP Connect · Generator Transport Logistics
        </span>
      </div>
    </div>
  );
}

export const TransportTable = ReturnTable;
