"use client";

import React from "react";
import { Customer } from "@/lib/db/schema";
import { Pencil, Trash2, Eye } from "lucide-react";

interface CustomerTableProps {
  customers: Customer[];
  onView: (customer: Customer) => void;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
}

export function formatIndianCurrency(amount: string | number | null | undefined): string {
  if (amount === null || amount === undefined || amount === "") return "₹0";
  const num = Number(amount);
  if (isNaN(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function CustomerTable({
  customers,
  onView,
  onEdit,
  onDelete,
}: CustomerTableProps) {
  if (customers.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-2xs">
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
          Customer Directory
        </span>
        <h3 className="text-base font-semibold text-slate-900">
          No customers found
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
          No customer records match your search criteria. Try a different query or add a new customer.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-label="Customers directory"
        className="overflow-x-auto focus:outline-none"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              <th className="py-3 px-6">Company</th>
              <th className="py-3 px-6">GST Number</th>
              <th className="py-3 px-6">Contact Person</th>
              <th className="py-3 px-6">Contact Phone</th>
              <th className="py-3 px-6">Additional Contacts</th>
              <th className="py-3 px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {customers.map((customer) => (
              <tr
                key={customer.id}
                onClick={() => onView(customer)}
                className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                {/* COMPANY Column: Company Name (Title) & Customer Name (Subtitle) */}
                <td className="py-3.5 px-6">
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {customer.companyName || customer.customerName}
                    </span>
                    <span className="text-xs text-slate-500 truncate mt-0.5">
                      {customer.customerName || "—"}
                    </span>
                  </div>
                </td>

                {/* GST NUMBER Column */}
                <td className="py-3.5 px-6 whitespace-nowrap">
                  {customer.gstNumber ? (
                    <span className="text-xs font-semibold text-slate-800 font-mono tracking-wide bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200 inline-block whitespace-nowrap tabular-nums">
                      {customer.gstNumber}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>

                {/* CONTACT PERSON Column */}
                <td className="py-3.5 px-6">
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-slate-900">
                      {customer.contactPerson || "—"}
                    </span>
                    {customer.primaryPersonRole && (
                      <span className="text-xs text-slate-500 truncate mt-0.5">
                        {customer.primaryPersonRole}
                      </span>
                    )}
                  </div>
                </td>

                {/* CONTACT PHONE NUMBER Column */}
                <td className="py-3.5 px-6 whitespace-nowrap">
                  {customer.phone ? (
                    <a
                      href={`tel:${customer.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs sm:text-sm font-medium text-slate-700 hover:text-[#083a60] hover:underline transition-colors whitespace-nowrap tabular-nums"
                      title={`Call ${customer.phone}`}
                    >
                      {customer.phone}
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>

                {/* ADDITIONAL PERSONS Column */}
                <td className="py-3.5 px-6">
                  {!customer.additionalPersons ||
                  !Array.isArray(customer.additionalPersons) ||
                  customer.additionalPersons.length === 0 ? (
                    <span className="text-xs text-slate-400">—</span>
                  ) : (
                    <div className="flex flex-col gap-1.5 min-w-[170px]">
                      {customer.additionalPersons.map((p, pIdx) => (
                        <div key={pIdx} className="flex flex-col text-xs min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-800">
                              {p.name || `Person #${pIdx + 2}`}
                            </span>
                            {p.role && (
                              <span className="text-[10px] font-medium text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.2 rounded">
                                {p.role}
                              </span>
                            )}
                          </div>
                          {p.phone && (
                            <a
                              href={`tel:${p.phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs text-slate-600 hover:text-[#083a60] hover:underline mt-0.5 transition-colors font-medium tabular-nums"
                              title={`Call ${p.name || "Contact"}: ${p.phone}`}
                            >
                              {p.phone}
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </td>

                {/* ACTIONS Column: View, Edit, Delete */}
                <td className="py-3.5 px-6 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onView(customer);
                      }}
                      className="p-1.5 rounded-md text-slate-400 hover:text-[#083a60] hover:bg-slate-100 transition-colors cursor-pointer"
                      title="View customer details"
                      aria-label={`View ${customer.companyName}`}
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(customer);
                      }}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Edit customer"
                      aria-label={`Edit ${customer.companyName}`}
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(customer);
                      }}
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete customer"
                      aria-label={`Delete ${customer.companyName}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Table Footer */}
      <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 flex items-center justify-between tabular-nums">
        <span>Showing {customers.length} customer{customers.length === 1 ? "" : "s"}</span>
        <span className="text-[11px] text-slate-400 hidden sm:inline">
          PTP Connect · Customer Directory
        </span>
      </div>
    </div>
  );
}
