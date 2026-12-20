"use client";

import React, { useState } from "react";
import { X, Loader2, ChevronDown } from "lucide-react";
import { Customer, RentalOrder } from "@/lib/db/schema";
import { CreateInvoiceInput } from "@/app/finance/actions";
import { formatINR } from "./invoices-table";

interface CreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInvoiceInput) => Promise<{ success: boolean; error?: string }>;
  rentalOrders: RentalOrder[];
  customers: Customer[];
  preselectedCustomer?: Customer | null;
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

function getDefaultDueDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().split("T")[0];
}

export function CreateInvoiceModal({
  isOpen,
  onClose,
  onSubmit,
  rentalOrders,
  customers,
  preselectedCustomer,
}: CreateInvoiceModalProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerGst, setCustomerGst] = useState<string>("");
  const [issueDate, setIssueDate] = useState<string>(getTodayDateString);
  const [dueDate, setDueDate] = useState<string>(getDefaultDueDateString);
  const [paymentTerms, setPaymentTerms] = useState<string>("Net 30");
  const [subtotal, setSubtotal] = useState<string>("0");
  const [gstAmount, setGstAmount] = useState<string>("0");
  const [transportCharges, setTransportCharges] = useState<string>("0");
  const [additionalCharges, setAdditionalCharges] = useState<string>("0");
  const [notes, setNotes] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // When opened with preselected customer, adjust state during render
  const [prevCustomer, setPrevCustomer] = useState(preselectedCustomer);
  if (prevCustomer !== preselectedCustomer) {
    setPrevCustomer(preselectedCustomer);
    if (preselectedCustomer) {
      setSelectedCustomerId(String(preselectedCustomer.id));
      setCustomerName(preselectedCustomer.companyName || preselectedCustomer.customerName);
      setCustomerGst(preselectedCustomer.gstNumber || "");
      if (preselectedCustomer.paymentTerms) {
        setPaymentTerms(preselectedCustomer.paymentTerms);
      }
    }
  }

  // When order is selected, auto-fill all financial breakdown!
  const handleOrderChange = (orderIdStr: string) => {
    setSelectedOrderId(orderIdStr);
    if (!orderIdStr) return;

    const order = rentalOrders.find((o) => String(o.id) === orderIdStr);
    if (order) {
      setCustomerName(order.customerName);
      if (order.customerId) {
        setSelectedCustomerId(String(order.customerId));
      }
      // Look up customer GST
      const matchingCust = customers.find(
        (c) =>
          c.id === order.customerId ||
          c.companyName?.toLowerCase() === order.customerName.toLowerCase()
      );
      if (matchingCust) {
        setCustomerGst(matchingCust.gstNumber || "");
        if (matchingCust.paymentTerms) setPaymentTerms(matchingCust.paymentTerms);
      }

      const rentalCharge = parseFloat(order.rentalCharge) || 0;
      const gst = parseFloat(order.gstAmount) || Math.round(rentalCharge * 0.18);
      const transport = parseFloat(order.transportCharges || "0") || 0;

      setSubtotal(String(rentalCharge));
      setGstAmount(String(gst));
      setTransportCharges(String(transport));
      setNotes(`Rental Order ${order.orderNumber} - ${order.generatorName} (${order.startDate} to ${order.endDate})`);
    }
  };

  const handleCustomerChange = (custIdStr: string) => {
    setSelectedCustomerId(custIdStr);
    const cust = customers.find((c) => String(c.id) === custIdStr);
    if (cust) {
      setCustomerName(cust.companyName || cust.customerName);
      setCustomerGst(cust.gstNumber || "");
      if (cust.paymentTerms) setPaymentTerms(cust.paymentTerms);
    }
  };

  // Auto calculate GST if subtotal changes manually
  const handleSubtotalChange = (val: string) => {
    setSubtotal(val);
    const num = parseFloat(val) || 0;
    const calcGst = Math.round(num * 0.18);
    setGstAmount(String(calcGst));
  };

  const totalCalculated =
    (parseFloat(subtotal) || 0) +
    (parseFloat(gstAmount) || 0) +
    (parseFloat(transportCharges) || 0) +
    (parseFloat(additionalCharges) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError("Please select or enter a customer name.");
      return;
    }
    if (totalCalculated <= 0) {
      setError("Invoice total must be greater than zero.");
      return;
    }

    setLoading(true);
    setError(null);

    const order = selectedOrderId
      ? rentalOrders.find((o) => String(o.id) === selectedOrderId)
      : null;

    const res = await onSubmit({
      orderId: order ? order.id : null,
      orderNumber: order ? order.orderNumber : undefined,
      customerId: selectedCustomerId ? parseInt(selectedCustomerId, 10) : null,
      customerName: customerName.trim(),
      customerGst: customerGst.trim() || undefined,
      issueDate,
      dueDate,
      subtotal,
      gstAmount,
      transportCharges,
      additionalCharges,
      totalAmount: String(totalCalculated),
      paymentTerms,
      notes,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to create invoice");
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
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Tax Billing Entry
            </span>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Generate Tax Invoice
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Link to an existing rental order or issue a custom tax invoice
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

            {/* Section 1: Contract & Customer */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Order Reference &amp; Billed Party
                </h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Link Rental Order (Optional)
                </label>
                <div className="relative">
                  <select
                    value={selectedOrderId}
                    onChange={(e) => handleOrderChange(e.target.value)}
                    className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] appearance-none cursor-pointer"
                  >
                    <option value="">-- No Rental Order (Custom Invoice) --</option>
                    {rentalOrders.map((ord) => (
                      <option key={ord.id} value={ord.id}>
                        {ord.orderNumber} • {ord.customerName} ({ord.generatorName})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Customer / Client <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => handleCustomerChange(e.target.value)}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] appearance-none cursor-pointer"
                    >
                      <option value="">-- Select Registered Customer --</option>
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
                    Billed Company Name <span className="text-rose-500">*</span>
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Customer GSTIN
                  </label>
                  <input
                    type="text"
                    value={customerGst}
                    onChange={(e) => setCustomerGst(e.target.value.toUpperCase())}
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Invoice Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payment Due Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Line Charges & Taxes */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Taxable Value, GST &amp; Additional Charges
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Base Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={subtotal}
                    onChange={(e) => handleSubtotalChange(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    GST 18% (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={gstAmount}
                    onChange={(e) => setGstAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Transport (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={transportCharges}
                    onChange={(e) => setTransportCharges(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Other (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={additionalCharges}
                    onChange={(e) => setAdditionalCharges(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payment Terms
                  </label>
                  <select
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  >
                    <option value="Cash">Cash on Delivery</option>
                    <option value="Net 15">Net 15 Days</option>
                    <option value="Net 30">Net 30 Days</option>
                    <option value="Immediate">Immediate / Advance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Invoice Notes / Particulars
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. DG Set hire for July cycle"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60]"
                  />
                </div>
              </div>
            </div>

            {/* Total Summary Card */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">Gross Total (Inc. Taxes &amp; Transport)</span>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Calculated automatically based on line charges
                </div>
              </div>
              <div className="text-xl font-bold text-slate-900 tabular-nums">
                {formatINR(totalCalculated)}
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
                  Generating Invoice...
                </>
              ) : (
                "Create Tax Invoice"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
