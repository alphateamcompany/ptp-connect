"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Calendar, ChevronDown, Loader2 } from "lucide-react";
import { RentalOrder } from "@/lib/db/schema";
import { CreateSiteLogInput } from "@/app/monitoring/actions";

interface NewSiteLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  rentalOrders: RentalOrder[];
  onSubmit: (
    data: CreateSiteLogInput
  ) => Promise<{ success: boolean; error?: string }>;
}

function getTodayFormatted(): string {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function NewSiteLogModal({
  isOpen,
  onClose,
  rentalOrders,
  onSubmit,
}: NewSiteLogModalProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [orderNumber, setOrderNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [generatorName, setGeneratorName] = useState("");
  const [logDate, setLogDate] = useState(getTodayFormatted());
  const [location, setLocation] = useState("");
  const [runningHours, setRunningHours] = useState("0");
  const [dieselFilled, setDieselFilled] = useState("0");
  const [dieselBalance, setDieselBalance] = useState("0");
  const [operatorRemarks, setOperatorRemarks] = useState("");
  const [breakdownReport, setBreakdownReport] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hiddenDateRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleOrderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const orderId = Number(e.target.value);
    if (!orderId) {
      setSelectedOrderId(null);
      setOrderNumber("");
      setCustomerName("");
      setGeneratorName("");
      return;
    }

    const order = rentalOrders.find((o) => o.id === orderId);
    if (order) {
      setSelectedOrderId(order.id);
      setOrderNumber(order.orderNumber);
      setCustomerName(order.customerName);
      setGeneratorName(order.generatorName);
    }
  };

  const handleNativeDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value; // YYYY-MM-DD
    if (val) {
      const [y, m, d] = val.split("-");
      setLogDate(`${d}/${m}/${y}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!orderNumber.trim()) {
      setError("Please select a rental order");
      return;
    }
    if (!logDate.trim()) {
      setError("Please enter a log date");
      return;
    }

    setLoading(true);
    try {
      const res = await onSubmit({
        orderId: selectedOrderId,
        orderNumber,
        customerName,
        generatorName,
        logDate,
        location: location.trim() || undefined,
        runningHours: parseInt(runningHours, 10) || 0,
        dieselFilled: parseInt(dieselFilled, 10) || 0,
        dieselBalance: parseInt(dieselBalance, 10) || 0,
        operatorRemarks: operatorRemarks.trim() || undefined,
        breakdownReport: breakdownReport.trim() || undefined,
      });

      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to save site log");
      }
    } catch (err) {
      setError((err as Error).message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const selectedOrder = rentalOrders.find((o) => o.id === selectedOrderId) || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-site-log-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Field Operations Entry
            </span>
            <h2
              id="new-site-log-title"
              className="text-lg font-bold text-slate-900 tracking-tight"
            >
              New Site Log
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Record daily generator runtime, diesel replenishment, and operator observations
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-6 space-y-5 bg-slate-50/40">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Section 1: Contract & Site Context */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Contract &amp; Deployment Context
                </h3>
                <span className="text-[11px] text-slate-400 font-medium">
                  Required
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Rental Order <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={selectedOrderId || ""}
                    onChange={handleOrderChange}
                    className="w-full appearance-none px-3.5 py-2 pr-10 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all cursor-pointer"
                  >
                    <option value="">Select active or existing rental order</option>
                    {rentalOrders.map((ro) => (
                      <option key={ro.id} value={ro.id}>
                        {ro.orderNumber} — {ro.customerName} ({ro.generatorName})
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
                {selectedOrder && (
                  <div className="mt-2.5 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400">Customer:</span>{" "}
                      <span className="font-semibold text-slate-900">
                        {selectedOrder.customerName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Asset:</span>{" "}
                      <span className="font-semibold text-slate-900">
                        {selectedOrder.generatorName}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Log Date <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full pl-3.5 pr-10 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => hiddenDateRef.current?.showPicker?.()}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                      aria-label="Pick date"
                    >
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <input
                      ref={hiddenDateRef}
                      type="date"
                      onChange={handleNativeDateChange}
                      className="sr-only"
                      tabIndex={-1}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Site Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Metro Construction Site, Phase 2"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Meter & Fuel Telemetry */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Meter &amp; Fuel Telemetry
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Running Hours
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={runningHours}
                    onChange={(e) => setRunningHours(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Diesel Filled (L)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={dieselFilled}
                    onChange={(e) => setDieselFilled(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Diesel Balance (L)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={dieselBalance}
                    onChange={(e) => setDieselBalance(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Observations & Breakdown Report */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Field Observations &amp; Incident Report
                </h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Operator Remarks
                </label>
                <textarea
                  rows={2}
                  value={operatorRemarks}
                  onChange={(e) => setOperatorRemarks(e.target.value)}
                  placeholder="e.g. Generator ran smoothly under normal load for 8 hours"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all resize-y placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Breakdown Report (leave blank if none)
                </label>
                <textarea
                  rows={2}
                  value={breakdownReport}
                  onChange={(e) => setBreakdownReport(e.target.value)}
                  placeholder="e.g. Minor oil leakage observed around filter seal (leave blank if none)"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all resize-y placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Modal Action Footer */}
          <div className="flex items-center justify-end gap-3 px-6 sm:px-7 py-4 border-t border-slate-200 bg-white shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Site Log</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
