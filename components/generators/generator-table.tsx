"use client";

import React, { useState, Fragment } from "react";
import { Generator, RentalOrder } from "@/lib/db/schema";
import {
  Trash2,
  Plus,
  Pencil,
  ExternalLink,
  History,
  ChevronDown,
} from "lucide-react";
import { GeneratorOrderDropdownList } from "./generator-order-history";

interface GeneratorTableProps {
  generators: Generator[];
  orderHistoryByGeneratorId?: Record<number, RentalOrder[]>;
  onEdit: (generator: Generator) => void;
  onDelete: (id: number) => Promise<void>;
  onOpenAddModal: () => void;
  onRowClick?: (generator: Generator) => void;
  onViewOrderHistory?: (generator: Generator) => void;
  canManage?: boolean;
}

export function GeneratorTable({
  generators,
  orderHistoryByGeneratorId = {},
  onEdit,
  onDelete,
  onOpenAddModal,
  onRowClick,
  onViewOrderHistory,
  canManage = true,
}: GeneratorTableProps) {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => new Set());

  const toggleHistoryDropdown = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const formatCurrency = (val: string | number | null) => {
    if (!val) return "-";
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (isNaN(num)) return String(val);
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  const getPurchasedYear = (dateStr: string | null) => {
    if (!dateStr) return "-";
    const match = dateStr.match(/\b(19\d\d|20\d\d)\b/);
    if (match) return match[1];
    return dateStr;
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "available":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            Available
          </span>
        );
      case "on rent":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
            On Rent
          </span>
        );
      case "maintenance":
      case "under maintenance":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
            Maintenance
          </span>
        );
      case "breakdown":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
            Breakdown
          </span>
        );
      case "sales":
      case "sold":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
            Sales
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
            {status}
          </span>
        );
    }
  };

  const handleDeleteClick = async (gen: Generator) => {
    if (confirm(`Are you sure you want to delete ${gen.generatorId} (${gen.name})?`)) {
      setDeletingId(gen.id);
      try {
        await onDelete(gen.id);
      } finally {
        setDeletingId(null);
      }
    }
  };

  if (generators.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-2xs">
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
          Fleet Asset Register
        </span>
        <h3 className="text-base font-semibold text-slate-900">
          No generators found
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
          No generators match your search criteria. Try adjusting your search or add a new generator to your fleet.
        </p>
        {canManage && (
          <button
            onClick={onOpenAddModal}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Generator
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Generators fleet register"
        className="overflow-x-auto focus:outline-none"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-5">ID</th>
              <th className="py-3 px-4">Assert ID</th>
              <th className="py-3 px-4">Generator</th>
              <th className="py-3 px-4 hidden sm:table-cell">Capacity</th>
              <th className="py-3 px-4 hidden sm:table-cell">Current Location</th>
              <th className="py-3 px-4 hidden sm:table-cell">Purchased Year</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {generators.map((gen) => {
              const genOrders = orderHistoryByGeneratorId[gen.id] ?? [];
              const isExpanded = expandedIds.has(gen.id);

              return (
                <Fragment key={gen.id}>
                  <tr
                    onClick={() => onRowClick?.(gen)}
                    className={`hover:bg-slate-50/80 transition-colors group ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${isExpanded ? "bg-slate-50/70" : ""}`}
                  >
                    {/* ID */}
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="font-mono font-semibold text-xs text-[#083a60] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md inline-block whitespace-nowrap tabular-nums">
                        {gen.generatorId}
                      </span>
                    </td>

                    {/* Assert ID */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {gen.assetId ? (
                        <span className="font-mono font-medium text-xs text-slate-700 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md inline-block tabular-nums">
                          {gen.assetId}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-mono">—</span>
                      )}
                    </td>

                    {/* Generator Name & Model */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 leading-tight">
                        {gen.name}
                      </div>
                      {gen.model && (
                        <div className="text-xs text-slate-500 font-medium mt-0.5">
                          {gen.model}
                        </div>
                      )}
                    </td>

                    {/* Capacity */}
                    <td className="py-3.5 px-4 hidden sm:table-cell whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {gen.capacityKva}
                      </span>
                      <span className="text-xs text-slate-500 ml-1 font-medium">
                        kVA
                      </span>
                    </td>

                    {/* Current Location (Live from Active Rental Orders / Yard) */}
                    <td className="py-3.5 px-4 hidden sm:table-cell">
                      {gen.currentLocation ? (
                        <span
                          className="text-slate-700 text-xs font-medium truncate max-w-[160px] block"
                          title={gen.currentLocation}
                        >
                          {gen.currentLocation}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>

                    {/* Purchased Year */}
                    <td className="py-3.5 px-4 hidden sm:table-cell whitespace-nowrap tabular-nums">
                      <div className="text-xs font-semibold text-slate-800">
                        {getPurchasedYear(gen.purchaseDate)}
                      </div>
                      {gen.purchaseCost && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {formatCurrency(gen.purchaseCost)}
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">{getStatusBadge(gen.status)}</td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleHistoryDropdown(gen.id);
                          }}
                          aria-expanded={isExpanded}
                          title={isExpanded ? "Hide order history" : "Show order history"}
                          aria-label={`Order history for ${gen.name} (${genOrders.length} orders)`}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer shrink-0 tabular-nums ${
                            isExpanded
                              ? "bg-[#083a60] text-white border-[#083a60]"
                              : genOrders.length > 0
                                ? "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-[#083a60]"
                                : "bg-white text-slate-400 border-slate-200 hover:bg-slate-50 hover:text-slate-600"
                          }`}
                        >
                          <History className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{genOrders.length}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {gen.driveLink && (
                          <a
                            href={gen.driveLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title="Open Drive Link"
                            aria-label={`Open Drive link for ${gen.name}`}
                            className="p-1.5 text-slate-500 hover:text-[#083a60] hover:bg-slate-100 rounded-md transition-colors cursor-pointer shrink-0 inline-flex items-center"
                          >
                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEdit(gen);
                              }}
                              title="Edit generator"
                              aria-label={`Edit ${gen.name}`}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer shrink-0"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteClick(gen);
                              }}
                              disabled={deletingId === gen.id}
                              title="Delete generator"
                              aria-label={`Delete ${gen.name}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-40 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-slate-50/70">
                      <td colSpan={8} className="px-4 sm:px-5 py-3.5">
                        <GeneratorOrderDropdownList
                          orders={genOrders}
                          generatorCode={gen.generatorId}
                          onOpenFullHistory={
                            onViewOrderHistory ? () => onViewOrderHistory(gen) : undefined
                          }
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Table footer with count */}
      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 flex items-center justify-between tabular-nums">
        <span>Showing {generators.length} generator{generators.length === 1 ? "" : "s"}</span>
        <span className="text-[11px] text-slate-400">PTP Connect · Fleet Asset Register</span>
      </div>
    </div>
  );
}
