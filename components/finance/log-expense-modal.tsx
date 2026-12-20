"use client";

import React, { useState } from "react";
import { X, Loader2, ChevronDown } from "lucide-react";
import { Generator } from "@/lib/db/schema";
import { CreateExpenseInput } from "@/app/finance/actions";

interface LogExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateExpenseInput) => Promise<{ success: boolean; error?: string }>;
  generators: Generator[];
}

export function LogExpenseModal({
  isOpen,
  onClose,
  onSubmit,
  generators,
}: LogExpenseModalProps) {
  const today = new Date().toISOString().split("T")[0];

  const [category, setCategory] = useState<string>("Diesel / Fuel");
  const [description, setDescription] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [expenseDate, setExpenseDate] = useState<string>(today);
  const [generatorId, setGeneratorId] = useState<string>("");
  const [vendor, setVendor] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("Bank Transfer");
  const [notes, setNotes] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount) || 0;
    if (numAmount <= 0) {
      setError("Please enter an amount greater than zero.");
      return;
    }
    if (!description.trim()) {
      setError("Please enter an expense description.");
      return;
    }

    setLoading(true);
    setError(null);

    const gen = generatorId
      ? generators.find((g) => String(g.id) === generatorId)
      : null;

    const res = await onSubmit({
      category,
      description: description.trim(),
      amount: String(numAmount),
      expenseDate,
      generatorId: gen ? gen.id : null,
      generatorName: gen ? gen.name : undefined,
      vendor: vendor.trim() || undefined,
      paymentMethod,
      notes: notes.trim() || null,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to log expense");
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Operational Outflow Entry
            </span>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Log Operational Expense
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Record generator fuel, maintenance, transport, or operator expenditure
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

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

            {/* Section 1: Classification & Date */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Expense Classification &amp; Particulars
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  >
                    <option value="Diesel / Fuel">Diesel / Fuel</option>
                    <option value="Maintenance & Repairs">Maintenance &amp; Repairs</option>
                    <option value="Transportation & Crane">Transportation &amp; Crane</option>
                    <option value="Operator Wages">Operator Wages</option>
                    <option value="Spare Parts">Spare Parts</option>
                    <option value="Site Utilities">Site Utilities</option>
                    <option value="Other">Other Expenses</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Expense Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description / Particulars <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. 500L Bulk Diesel supply for Metro Site"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                />
              </div>
            </div>

            {/* Section 2: Cost, Asset & Payee */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Amount, Asset Allocation &amp; Payee
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Generator (Optional)
                  </label>
                  <div className="relative">
                    <select
                      value={generatorId}
                      onChange={(e) => setGeneratorId(e.target.value)}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] appearance-none cursor-pointer"
                    >
                      <option value="">-- General Fleet --</option>
                      {generators.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Vendor / Payee Name
                  </label>
                  <input
                    type="text"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    placeholder="e.g. Indian Oil / Tech Service"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payment Mode
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  >
                    <option value="Bank Transfer">Bank Transfer / IMPS</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Bill # 4920 attached"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 px-6 sm:px-7 py-4 border-t border-slate-200 bg-white shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-2xs transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Logging Expense...
                </>
              ) : (
                "Save Expense"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
