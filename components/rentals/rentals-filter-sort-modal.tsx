"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  SlidersHorizontal,
  ArrowUpDown,
  Building2,
  Calendar,
  RotateCcw,
  Check,
} from "lucide-react";
import { RentalOrder } from "@/lib/db/schema";
import { getOrderFinancialYear } from "@/lib/rentals-calc";

export interface RentalFilterSortState {
  statusFilter: string;
  typeFilter: string;
  billingCompanyFilter: string;
  financialYearFilter: string;
  dateFilterPreset: string;
  customStartDate: string;
  customEndDate: string;
  dateFilterMode: "active" | "start";
  sortBy: string;
}

export const DEFAULT_RENTAL_FILTER_SORT: RentalFilterSortState = {
  statusFilter: "All",
  typeFilter: "All",
  billingCompanyFilter: "All",
  financialYearFilter: "All",
  dateFilterPreset: "All",
  customStartDate: "",
  customEndDate: "",
  dateFilterMode: "active",
  sortBy: "order_asc",
};

interface RentalsFilterSortModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFilters: RentalFilterSortState;
  onApply: (nextFilters: RentalFilterSortState) => void;
  orders: RentalOrder[];
  billingCompanyOptions: string[];
  financialYearOptions: string[];
}

const STATUS_OPTIONS = [
  { value: "All", label: "All Status" },
  { value: "Active", label: "Active" },
  { value: "Completed", label: "Completed" },
] as const;

const TYPE_OPTIONS = [
  { value: "All", label: "All Types" },
  { value: "Daily", label: "Daily" },
  { value: "Weekly", label: "Weekly" },
  { value: "Monthly", label: "Monthly" },
] as const;

const DATE_PRESET_OPTIONS = [
  { value: "All", label: "All Dates" },
  { value: "ThisMonth", label: "This Month" },
  { value: "LastMonth", label: "Last Month" },
  { value: "ThisFY", label: "This FY (Apr–Mar)" },
  { value: "LastFY", label: "Last FY" },
  { value: "ThisYear", label: "This Year (Jan–Dec)" },
  { value: "Custom", label: "Custom Range..." },
] as const;

const SORT_OPTIONS = [
  { value: "order_asc", label: "Order ID (Ascending)" },
  { value: "order_desc", label: "Order ID (Descending)" },
  { value: "total_desc", label: "Total: High to Low" },
  { value: "total_asc", label: "Total: Low to High" },
  { value: "customer_asc", label: "Customer (A-Z)" },
  { value: "newest", label: "Newest First" },
] as const;

export function RentalsFilterSortModal({
  isOpen,
  onClose,
  currentFilters,
  onApply,
  orders,
  billingCompanyOptions,
  financialYearOptions,
}: RentalsFilterSortModalProps) {
  const [draft, setDraft] = useState<RentalFilterSortState>(currentFilters);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasDraftChanges =
    draft.statusFilter !== "All" ||
    draft.typeFilter !== "All" ||
    draft.billingCompanyFilter !== "All" ||
    draft.financialYearFilter !== "All" ||
    draft.dateFilterPreset !== "All" ||
    draft.customStartDate !== "" ||
    draft.customEndDate !== "" ||
    draft.dateFilterMode !== "active" ||
    draft.sortBy !== "order_asc";

  const handleResetDraft = () => {
    setDraft(DEFAULT_RENTAL_FILTER_SORT);
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rentals-filter-sort-title"
    >
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#083a60] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="rentals-filter-sort-title"
                className="text-base sm:text-lg font-bold text-slate-900"
              >
                Filter & Sort Orders
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Narrow down and order your rental agreements
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Status */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Status
            </label>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => {
                const active = draft.statusFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, statusFilter: opt.value }))
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? "bg-[#083a60] text-white border-[#083a60] shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rental Type */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Rental Type
            </label>
            <div className="flex flex-wrap gap-2">
              {TYPE_OPTIONS.map((opt) => {
                const active = draft.typeFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, typeFilter: opt.value }))
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? "bg-[#083a60] text-white border-[#083a60] shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Billing Company */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Billing Company</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, billingCompanyFilter: "All" }))
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  draft.billingCompanyFilter === "All"
                    ? "bg-[#083a60] text-white border-[#083a60] shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                All ({orders.length})
              </button>
              {billingCompanyOptions.map((comp) => {
                const count = orders.filter(
                  (o) => o.billingCompany?.toLowerCase() === comp.toLowerCase()
                ).length;
                const active =
                  draft.billingCompanyFilter.toLowerCase() === comp.toLowerCase();
                return (
                  <button
                    key={comp}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, billingCompanyFilter: comp }))
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? "bg-[#083a60] text-white border-[#083a60] shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {comp}{" "}
                    {count > 0 && (
                      <span className="opacity-75 font-normal">({count})</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Financial Year (Apr - Mar) */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Financial Year (Apr – Mar)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, financialYearFilter: "All" }))
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  draft.financialYearFilter === "All"
                    ? "bg-[#083a60] text-white border-[#083a60] shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                All Years ({orders.length})
              </button>
              {financialYearOptions.map((fy) => {
                const count = orders.filter(
                  (o) => getOrderFinancialYear(o) === fy
                ).length;
                const active = draft.financialYearFilter === fy;
                return (
                  <button
                    key={fy}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, financialYearFilter: fy }))
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? "bg-[#083a60] text-white border-[#083a60] shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    FY {fy}{" "}
                    {count > 0 && (
                      <span className="opacity-75 font-normal">({count})</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Filter */}
          <div className="space-y-3">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Date Filter</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {DATE_PRESET_OPTIONS.map((opt) => {
                const active =
                  opt.value === "Custom"
                    ? draft.dateFilterPreset === "Custom" ||
                      Boolean(draft.customStartDate) ||
                      Boolean(draft.customEndDate)
                    : draft.dateFilterPreset === opt.value &&
                      !draft.customStartDate &&
                      !draft.customEndDate;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        dateFilterPreset: opt.value,
                        ...(opt.value !== "Custom"
                          ? { customStartDate: "", customEndDate: "" }
                          : {}),
                      }));
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? "bg-[#083a60] text-white border-[#083a60] shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {(draft.dateFilterPreset === "Custom" ||
              draft.customStartDate ||
              draft.customEndDate) && (
              <div className="flex flex-wrap items-center gap-3 p-3.5 bg-slate-50/90 rounded-xl border border-slate-200 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700">From:</span>
                  <input
                    type="date"
                    value={draft.customStartDate}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        customStartDate: e.target.value,
                        dateFilterPreset: "Custom",
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-[#083a60] focus:outline-none cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700">To:</span>
                  <input
                    type="date"
                    value={draft.customEndDate}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        customEndDate: e.target.value,
                        dateFilterPreset: "Custom",
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-[#083a60] focus:outline-none cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-2 sm:pl-2 sm:border-l sm:border-slate-200">
                  <span className="text-slate-500 font-medium">Match:</span>
                  <select
                    value={draft.dateFilterMode}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        dateFilterMode: e.target.value as "active" | "start",
                      }))
                    }
                    className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs focus:ring-2 focus:ring-[#083a60] focus:outline-none cursor-pointer font-semibold"
                  >
                    <option value="active">Active in Period</option>
                    <option value="start">Order Start Date</option>
                  </select>
                </div>
                {(draft.customStartDate || draft.customEndDate) && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        customStartDate: "",
                        customEndDate: "",
                        dateFilterPreset: "All",
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors ml-auto cursor-pointer"
                    title="Clear custom date filter"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear Dates</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sort By */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <span>Sort By</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SORT_OPTIONS.map((opt) => {
                const active = draft.sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, sortBy: opt.value }))
                    }
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border text-left ${
                      active
                        ? "bg-blue-50/70 text-[#083a60] border-[#083a60] font-bold"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-[#083a60] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/60 shrink-0">
          <button
            type="button"
            onClick={handleResetDraft}
            disabled={!hasDraftChanges}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2 rounded-xl bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
