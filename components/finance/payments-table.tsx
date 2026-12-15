"use client";

import React from "react";
import { Payment } from "@/lib/db/schema";
import {
  Trash2,
  Plus,
} from "lucide-react";
import { formatINR, formatDate } from "./invoices-table";

interface PaymentsTableProps {
  payments: Payment[];
  onDeletePayment: (payment: Payment) => void;
  onOpenRecordModal: () => void;
}

export function PaymentsTable({
  payments,
  onDeletePayment,
  onOpenRecordModal,
}: PaymentsTableProps) {
  const getMethodBadge = (method: string) => {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border bg-slate-100 text-slate-700 border-slate-200 whitespace-nowrap">
        {method}
      </span>
    );
  };

  if (payments.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-2xs">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Collections Ledger
        </div>
        <h3 className="text-base font-semibold text-slate-900 mt-1">
          No payment transactions logged
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
          No collections match your search. Record a customer payment against an invoice or custom billing.
        </p>
        <button
          type="button"
          onClick={onOpenRecordModal}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold rounded-lg transition-colors shadow-2xs cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          <span>Record Payment</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Customer payment receipts"
        className="overflow-x-auto focus:outline-none"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Receipt #</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Payment Date</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Customer</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Invoice Ref</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Payment Mode</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Reference / UTR</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Amount Received</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-center">Status</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {payments.map((pay) => (
              <tr
                key={pay.id}
                className="hover:bg-slate-50/80 transition-colors group"
              >
                {/* Receipt # */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="text-slate-900 font-semibold font-mono text-xs tabular-nums">
                    {pay.paymentNumber}
                  </span>
                </td>

                {/* Payment Date */}
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 text-xs tabular-nums">
                  {formatDate(pay.paymentDate)}
                </td>

                {/* Customer */}
                <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-900">
                  {pay.customerName}
                </td>

                {/* Invoice Ref */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {pay.invoiceNumber ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 font-mono tabular-nums">
                      {pay.invoiceNumber}
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs">—</span>
                  )}
                </td>

                {/* Payment Mode */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {getMethodBadge(pay.paymentMethod)}
                </td>

                {/* Reference Number */}
                <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-slate-600 tabular-nums">
                  {pay.referenceNumber || "—"}
                </td>

                {/* Amount */}
                <td className="py-3.5 px-4 whitespace-nowrap text-right font-semibold text-slate-900 tabular-nums">
                  +{formatINR(pay.amount)}
                </td>

                {/* Status */}
                <td className="py-3.5 px-4 whitespace-nowrap text-center">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    {pay.status || "Completed"}
                  </span>
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 whitespace-nowrap text-right">
                  <button
                    type="button"
                    onClick={() => onDeletePayment(pay)}
                    title="Delete Payment Record"
                    aria-label={`Delete payment ${pay.paymentNumber}`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 tabular-nums">
        <span>
          Showing <span className="font-semibold text-slate-900">{payments.length}</span>{" "}
          {payments.length === 1 ? "receipt" : "receipts"}
        </span>
        <span className="text-[11px] font-medium text-slate-500">
          PTP Connect · Collections Ledger
        </span>
      </div>
    </div>
  );
}
