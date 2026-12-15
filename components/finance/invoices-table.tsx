"use client";

import React from "react";
import { Invoice } from "@/lib/db/schema";
import {
  Printer,
  Trash2,
  Plus,
} from "lucide-react";

import { formatINR, formatDate } from "@/lib/utils";
export { formatINR, formatDate };

interface InvoicesTableProps {
  invoices: Invoice[];
  onViewInvoice: (invoice: Invoice) => void;
  onRecordPayment: (invoice: Invoice) => void;
  onDeleteInvoice: (invoice: Invoice) => void;
  onOpenCreateModal: () => void;
}

export function InvoicesTable({
  invoices,
  onViewInvoice,
  onRecordPayment,
  onDeleteInvoice,
  onOpenCreateModal,
}: InvoicesTableProps) {
  const today = new Date().toISOString().split("T")[0];

  const getStatusBadge = (inv: Invoice) => {
    const balance = parseFloat(inv.balanceAmount) || 0;
    const isOverdue = balance > 0 && inv.dueDate && inv.dueDate < today;

    if (isOverdue) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap shrink-0">
          Overdue
        </span>
      );
    }

    const s = inv.status.toLowerCase();
    if (s === "paid" || balance <= 0) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap shrink-0">
          Paid
        </span>
      );
    }

    if (s === "partially paid" || (parseFloat(inv.paidAmount) > 0 && balance > 0)) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap shrink-0">
          Partially Paid
        </span>
      );
    }

    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap shrink-0">
        Pending
      </span>
    );
  };

  if (invoices.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-2xs">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Tax Invoice Ledger
        </div>
        <h3 className="text-base font-semibold text-slate-900 mt-1">
          No invoices found
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
          No invoices match your search or filter. Create a new invoice from an active rental order.
        </p>
        <button
          type="button"
          onClick={onOpenCreateModal}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold rounded-lg transition-colors shadow-2xs cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          <span>Create Invoice</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Tax invoices register"
        className="overflow-x-auto focus:outline-none"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Invoice #</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Customer</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Order Ref</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Issue Date</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Due Date</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Total Amount</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Paid</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Balance</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-center">Status</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoices.map((inv) => {
              const balance = parseFloat(inv.balanceAmount) || 0;
              const hasBalance = balance > 0;
              const isOverdue = hasBalance && inv.dueDate && inv.dueDate < today;

              return (
                <tr
                  key={inv.id}
                  className="hover:bg-slate-50/80 transition-colors group"
                >
                  {/* Invoice # */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onViewInvoice(inv)}
                      className="text-[#083a60] hover:text-[#0c4a7e] hover:underline font-mono text-xs font-semibold tabular-nums text-left cursor-pointer"
                    >
                      {inv.invoiceNumber}
                    </button>
                  </td>

                  {/* Customer */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-medium text-slate-900">{inv.customerName}</div>
                    {inv.customerGst && (
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                        GST: {inv.customerGst}
                      </div>
                    )}
                  </td>

                  {/* Order Ref */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {inv.orderNumber ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 font-mono tabular-nums">
                        {inv.orderNumber}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </td>

                  {/* Issue Date */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 text-xs tabular-nums">
                    {formatDate(inv.issueDate)}
                  </td>

                  {/* Due Date */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums">
                    <span
                      className={
                        isOverdue
                          ? "text-rose-600 font-semibold"
                          : "text-slate-600"
                      }
                    >
                      {formatDate(inv.dueDate)}
                    </span>
                  </td>

                  {/* Total Amount */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right font-semibold text-slate-900 tabular-nums">
                    {formatINR(inv.totalAmount)}
                  </td>

                  {/* Paid */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right text-slate-700 font-medium tabular-nums">
                    {formatINR(inv.paidAmount)}
                  </td>

                  {/* Balance */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right font-semibold tabular-nums">
                    <span className={hasBalance ? "text-rose-600" : "text-slate-500"}>
                      {formatINR(inv.balanceAmount)}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-center">
                    {getStatusBadge(inv)}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1">
                      {/* View & Print */}
                      <button
                        type="button"
                        onClick={() => onViewInvoice(inv)}
                        title="View & Print Tax Invoice"
                        aria-label={`Print invoice ${inv.invoiceNumber}`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-[#083a60] hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Printer className="w-4 h-4" aria-hidden="true" />
                      </button>

                      {/* Collect Payment */}
                      {hasBalance && (
                        <button
                          type="button"
                          onClick={() => onRecordPayment(inv)}
                          title="Record Payment"
                          className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-[#083a60] text-slate-700 hover:text-white border border-slate-200 hover:border-[#083a60] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Pay
                        </button>
                      )}

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => onDeleteInvoice(inv)}
                        title="Delete Invoice"
                        aria-label={`Delete invoice ${inv.invoiceNumber}`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 tabular-nums">
        <span>
          Showing <span className="font-semibold text-slate-900">{invoices.length}</span>{" "}
          {invoices.length === 1 ? "invoice" : "invoices"}
        </span>
        <span className="text-[11px] font-medium text-slate-500">
          PTP Connect · Tax Invoice Ledger
        </span>
      </div>
    </div>
  );
}
