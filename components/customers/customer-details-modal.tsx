"use client";

import React, { useState } from "react";
import {
  X,
  Pencil,
  Trash2,
  Phone,
  Copy,
  Check,
} from "lucide-react";
import { Customer } from "@/lib/db/schema";
import { formatIndianCurrency } from "./customer-table";
import { SidePanel, useSidePanelClose } from "@/components/ui/side-panel";

interface CustomerDetailsModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
}

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function CustomerDetailsModal({
  customer,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: CustomerDetailsModalProps) {
  if (!isOpen || !customer) return null;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="customer-details-modal-title"
      className="sm:max-w-2xl"
    >
      <CustomerDetailsContent
        customer={customer}
        onClose={onClose}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </SidePanel>
  );
}

function CustomerDetailsContent({
  customer,
  onClose,
  onEdit,
  onDelete,
}: Omit<CustomerDetailsModalProps, "isOpen" | "customer"> & {
  customer: Customer;
}) {
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const requestClose = useSidePanelClose();
  const handleClose = requestClose ?? onClose;

  const phoneNumbers = customer.phone
    ? customer.phone
        .split(/[,;\n]+/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const emailList = customer.email
    ? customer.email
        .split(/[,;\n]+/)
        .map((e) => e.trim())
        .filter(Boolean)
    : [];

  const handleCopyPhone = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedPhone(num);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  const handleCopyEmail = (em: string) => {
    navigator.clipboard.writeText(em);
    setCopiedEmail(em);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Customer Account Record
          </span>
          <h1
            id="customer-details-modal-title"
            className="text-lg font-bold text-slate-900 tracking-tight truncate"
          >
            {customer.companyName || customer.customerName}
          </h1>
          {customer.customerName && (
            <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
              Account Holder: {customer.customerName}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          aria-label="Close"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-6 space-y-6">
        {/* Commercial Terms & Account Standing */}
        <section
          aria-labelledby="customer-standing-heading"
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
            <span
              id="customer-standing-heading"
              className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block"
            >
              Commercial Terms &amp; Account Standing
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-slate-200">
            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
                Payment Terms
              </dt>
              <dd className="text-sm font-semibold text-slate-900">
                {customer.paymentTerms || "Cash"}
              </dd>
            </div>

            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
                Outstanding Due
              </dt>
              <dd className="text-sm font-semibold text-slate-900 tabular-nums">
                {formatIndianCurrency(customer.outstandingAmount)}
              </dd>
            </div>

            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
                Customer Since
              </dt>
              <dd className="text-sm font-semibold text-slate-900 tabular-nums">
                {formatDate(customer.createdAt)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Contact Details */}
        <section aria-labelledby="customer-contact-heading" className="space-y-2.5">
          <h2
            id="customer-contact-heading"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
          >
            Contact Information
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
            {/* Contact Person */}
            <div className="px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Primary Contact Person
                </span>
                {customer.primaryPersonRole && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                    {customer.primaryPersonRole}
                  </span>
                )}
              </div>
              <span className="text-sm font-semibold text-slate-900 mt-1 block">
                {customer.contactPerson || (
                  <span className="text-slate-400 font-normal">Not specified</span>
                )}
              </span>
            </div>

            {/* Phone Numbers */}
            <div className="px-4 py-3.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
                Phone Number{phoneNumbers.length > 1 ? "s" : ""}
              </span>
              {phoneNumbers.length === 0 ? (
                <span className="text-sm text-slate-400">Not specified</span>
              ) : (
                <div className="space-y-1.5">
                  {phoneNumbers.map((phone, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-2 bg-slate-50/80 hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors"
                    >
                      <a
                        href={`tel:${phone}`}
                        className="text-sm font-medium text-[#083a60] hover:text-[#0c4a7e] hover:underline transition-colors tabular-nums"
                      >
                        {phone}
                        {index === 0 && phoneNumbers.length > 1 && (
                          <span className="ml-2 text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                            Primary
                          </span>
                        )}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(phone)}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-white transition-colors cursor-pointer"
                        title="Copy phone number"
                        aria-label={`Copy phone number ${phone}`}
                      >
                        {copiedPhone === phone ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Email */}
            <div className="px-4 py-3.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
                Email Address{emailList.length > 1 ? "es" : ""}
              </span>
              {emailList.length === 0 ? (
                <span className="text-sm text-slate-400">Not specified</span>
              ) : (
                <div className="space-y-1.5">
                  {emailList.map((email, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-2 bg-slate-50/80 hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors"
                    >
                      <a
                        href={`mailto:${email}`}
                        className="text-sm font-medium text-[#083a60] hover:text-[#0c4a7e] hover:underline transition-colors truncate"
                      >
                        {email}
                        {index === 0 && emailList.length > 1 && (
                          <span className="ml-2 text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                            Primary
                          </span>
                        )}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(email)}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-white transition-colors cursor-pointer shrink-0"
                        title="Copy email address"
                        aria-label={`Copy email address ${email}`}
                      >
                        {copiedEmail === email ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Additional Persons */}
        {customer.additionalPersons &&
          Array.isArray(customer.additionalPersons) &&
          customer.additionalPersons.length > 0 && (
            <section aria-labelledby="additional-persons-heading" className="space-y-2.5">
              <h2
                id="additional-persons-heading"
                className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
              >
                Additional Authorized Contacts ({customer.additionalPersons.length})
              </h2>
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                {customer.additionalPersons.map((person, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900">
                          {person.name || `Person #${idx + 2}`}
                        </span>
                        {person.role && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                            {person.role}
                          </span>
                        )}
                      </div>
                      {person.phone ? (
                        <div className="mt-1 flex items-center gap-2">
                          <a
                            href={`tel:${person.phone}`}
                            className="text-xs sm:text-sm font-medium text-[#083a60] hover:text-[#0c4a7e] hover:underline inline-flex items-center gap-1.5 transition-colors tabular-nums"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{person.phone}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(person.phone!)}
                            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Copy phone number"
                            aria-label={`Copy phone number ${person.phone}`}
                          >
                            {copiedPhone === person.phone ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 mt-1 block">
                          No phone number
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

        {/* Tax & GST Details */}
        <section aria-labelledby="tax-id-heading" className="space-y-2.5">
          <h2
            id="tax-id-heading"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
          >
            Tax &amp; Identification
          </h2>
          <dl className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
            <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              GST Number
            </dt>
            <dd className="text-sm font-semibold text-slate-900 tracking-wide font-mono mt-1 tabular-nums">
              {customer.gstNumber || (
                <span className="font-sans font-normal text-slate-400">
                  Not registered / None
                </span>
              )}
            </dd>
          </dl>
        </section>

        {/* Addresses */}
        <section aria-labelledby="addresses-heading" className="space-y-2.5">
          <h2
            id="addresses-heading"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
          >
            Registered &amp; Site Addresses
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-white px-4 py-3.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Billing Address
              </dt>
              <dd className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                {customer.billingAddress || (
                  <span className="text-slate-400">No billing address provided</span>
                )}
              </dd>
            </div>

            <div className="bg-white px-4 py-3.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Site Address
              </dt>
              <dd className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                {customer.siteAddress || (
                  <span className="text-slate-400">No site address provided</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        {/* Notes */}
        {customer.notes && (
          <section aria-labelledby="customer-notes-heading" className="space-y-2.5">
            <h2
              id="customer-notes-heading"
              className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
            >
              Account Notes
            </h2>
            <div className="px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {customer.notes}
            </div>
          </section>
        )}
      </div>

        {/* Panel Footer */}
        <div className="flex items-center justify-between px-6 sm:px-7 py-4 bg-slate-50/70 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => onDelete(customer)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Customer</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onEdit(customer)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit Details</span>
            </button>
          </div>
        </div>
      </div>
  );
}
