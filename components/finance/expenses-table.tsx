"use client";

import React from "react";
import { Expense } from "@/lib/db/schema";
import {
  Trash2,
  Plus,
} from "lucide-react";
import { formatINR, formatDate } from "./invoices-table";

interface ExpensesTableProps {
  expenses: Expense[];
  onDeleteExpense: (expense: Expense) => void;
  onOpenLogModal: () => void;
}

export function ExpensesTable({
  expenses,
  onDeleteExpense,
  onOpenLogModal,
}: ExpensesTableProps) {
  const getCategoryBadge = (category: string) => {
    const c = (category || "").toLowerCase();
    if (c.includes("diesel") || c.includes("fuel")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          {category}
        </span>
      );
    }
    if (c.includes("maintenance") || c.includes("repair")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
          {category}
        </span>
      );
    }
    if (c.includes("transport") || c.includes("crane")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
          {category}
        </span>
      );
    }
    if (c.includes("spare") || c.includes("part")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
          {category}
        </span>
      );
    }
    if (c.includes("wage") || c.includes("operator")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
          {category}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        {category}
      </span>
    );
  };

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-2xs">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Operational Expense Ledger
        </div>
        <h3 className="text-base font-semibold text-slate-900 mt-1">
          No operational expenses logged
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
          No expenses match your search. Log generator fuel, maintenance, transport, or operator expenses.
        </p>
        <button
          type="button"
          onClick={onOpenLogModal}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold rounded-lg transition-colors shadow-2xs cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          <span>Log Expense</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Operational expenses register"
        className="overflow-x-auto focus:outline-none"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Expense #</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Date</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Category</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Description</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Generator</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Vendor / Payee</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0">Mode</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Amount (₹)</th>
              <th className="py-3 px-4 whitespace-nowrap shrink-0 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {expenses.map((exp) => (
              <tr
                key={exp.id}
                className="hover:bg-slate-50/80 transition-colors group"
              >
                {/* Expense # */}
                <td className="py-3.5 px-4 whitespace-nowrap font-semibold">
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {exp.expenseNumber}
                  </span>
                </td>

                {/* Date */}
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 text-xs tabular-nums">
                  {formatDate(exp.expenseDate)}
                </td>

                {/* Category */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {getCategoryBadge(exp.category)}
                </td>

                {/* Description */}
                <td className="py-3.5 px-4 text-slate-800 font-medium max-w-xs truncate">
                  {exp.description}
                </td>

                {/* Generator */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {exp.generatorName ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                      {exp.generatorName}
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs">General Fleet</span>
                  )}
                </td>

                {/* Vendor / Payee */}
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 text-xs">
                  {exp.vendor || "—"}
                </td>

                {/* Payment Mode */}
                <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 font-medium">
                  {exp.paymentMethod || "Bank Transfer"}
                </td>

                {/* Amount */}
                <td className="py-3.5 px-4 whitespace-nowrap text-right font-semibold text-rose-600 tabular-nums">
                  -{formatINR(exp.amount)}
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 whitespace-nowrap text-right">
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(exp)}
                    title="Delete Expense Record"
                    aria-label={`Delete expense ${exp.expenseNumber}`}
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
          Showing <span className="font-semibold text-slate-900">{expenses.length}</span>{" "}
          {expenses.length === 1 ? "expense" : "expenses"}
        </span>
        <span className="text-[11px] font-medium text-slate-500">
          PTP Connect · Expense Ledger
        </span>
      </div>
    </div>
  );
}
