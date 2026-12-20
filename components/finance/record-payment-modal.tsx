"use client";

import React, { useState } from "react";
import { X, Loader2, ChevronDown } from "lucide-react";
import { Customer, Invoice } from "@/lib/db/schema";
import { RecordPaymentInput } from "@/app/finance/actions";
import { formatINR } from "./invoices-table";

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: RecordPaymentInput) => Promise<{ success: boolean; error?: string }>;
  invoices: Invoice[];
  customers: Customer[];
  preselectedInvoice?: Invoice | null;
  preselectedCustomer?: Customer | null;
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

export function RecordPaymentModal({
  isOpen,
  onClose,
  onSubmit,
  invoices,
  customers,
  preselectedInvoice,
  preselectedCustomer,
}: RecordPaymentModalProps) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(getTodayDateString);
  const [paymentMethod, setPaymentMethod] = useState<string>("NEFT / RTGS");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prevSelection, setPrevSelection] = useState<{
    inv?: Invoice | null;
    cust?: Customer | null;
  }>({
    inv: preselectedInvoice,
    cust: preselectedCustomer,
  });

  if (
    prevSelection.inv !== preselectedInvoice ||
    prevSelection.cust !== preselectedCustomer
  ) {
    setPrevSelection({ inv: preselectedInvoice, cust: preselectedCustomer });
    if (preselectedInvoice) {
      setSelectedInvoiceId(String(preselectedInvoice.id));
      setCustomerName(preselectedInvoice.customerName);
      if (preselectedInvoice.customerId) {
        setSelectedCustomerId(String(preselectedInvoice.customerId));
      }
      setAmount(String(parseFloat(preselectedInvoice.balanceAmount) || 0));
      setNotes(`Payment for ${preselectedInvoice.invoiceNumber}`);
    } else if (preselectedCustomer) {
      setSelectedCustomerId(String(preselectedCustomer.id));
      setCustomerName(preselectedCustomer.companyName || preselectedCustomer.customerName);
      const balance = parseFloat(preselectedCustomer.outstandingAmount || "0") || 0;
      setAmount(balance > 0 ? String(balance) : "");
      setNotes(`Payment from ${preselectedCustomer.companyName}`);
    }
  }

  const handleInvoiceChange = (invIdStr: string) => {
    setSelectedInvoiceId(invIdStr);
    if (!invIdStr) return;

    const inv = invoices.find((i) => String(i.id) === invIdStr);
    if (inv) {
      setCustomerName(inv.customerName);
      if (inv.customerId) {
        setSelectedCustomerId(String(inv.customerId));
      }
      const balance = parseFloat(inv.balanceAmount) || 0;
      setAmount(String(balance));
      setNotes(`Settlement for ${inv.invoiceNumber}`);
    }
  };

  const handleCustomerChange = (custIdStr: string) => {
    setSelectedCustomerId(custIdStr);
    const cust = customers.find((c) => String(c.id) === custIdStr);
    if (cust) {
      setCustomerName(cust.companyName || cust.customerName);
      const balance = parseFloat(cust.outstandingAmount || "0") || 0;
      if (balance > 0 && !amount) {
        setAmount(String(balance));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount) || 0;
    if (numAmount <= 0) {
      setError("Please enter a valid payment amount greater than zero.");
      return;
    }
    if (!customerName.trim()) {
      setError("Please select or enter the customer name.");
      return;
    }

    setLoading(true);
    setError(null);

    const inv = selectedInvoiceId
      ? invoices.find((i) => String(i.id) === selectedInvoiceId)
      : null;

    const res = await onSubmit({
      invoiceId: inv ? inv.id : null,
      invoiceNumber: inv ? inv.invoiceNumber : undefined,
      customerId: selectedCustomerId ? parseInt(selectedCustomerId, 10) : null,
      customerName: customerName.trim(),
      amount: String(numAmount),
      paymentDate,
      paymentMethod,
      referenceNumber: referenceNumber.trim() || undefined,
      notes: notes.trim() || null,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to record payment");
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
              Collections Ledger Entry
            </span>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Record Payment / Collection
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Log customer receipt against an invoice or receivable account balance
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

            {/* Section 1: Allocation */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Invoice &amp; Customer Allocation
                </h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Invoice (Optional)
                </label>
                <div className="relative">
                  <select
                    value={selectedInvoiceId}
                    onChange={(e) => handleInvoiceChange(e.target.value)}
                    className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] appearance-none cursor-pointer"
                  >
                    <option value="">-- General / Direct Customer Payment --</option>
                    {invoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} • {inv.customerName} (Bal: {formatINR(inv.balanceAmount)})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Customer <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => handleCustomerChange(e.target.value)}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] appearance-none cursor-pointer"
                    >
                      <option value="">-- Select Customer --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.companyName || c.customerName}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payer Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. BuildPro Constructions"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Settlement Details */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Settlement Amount, Date &amp; Mode
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Amount Received (₹) <span className="text-rose-500">*</span>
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
                    Payment Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payment Mode <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  >
                    <option value="NEFT / RTGS">NEFT / RTGS Bank Transfer</option>
                    <option value="UPI">UPI (GPay / PhonePe / QR)</option>
                    <option value="Bank Transfer">Direct IMPS / Bank Transfer</option>
                    <option value="Cheque">Cheque Deposit</option>
                    <option value="Cash">Cash Receipt</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Ref / UTR / Cheque #
                  </label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g. HDFC928172901"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Part payment received via NEFT"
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
                  Recording Payment...
                </>
              ) : (
                "Save Payment Record"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
