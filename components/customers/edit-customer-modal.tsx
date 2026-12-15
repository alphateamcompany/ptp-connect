"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, Plus, Trash2, ChevronDown } from "lucide-react";
import { Customer, AdditionalPerson } from "@/lib/db/schema";
import { CreateCustomerInput } from "@/app/customers/actions";

interface EditCustomerModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    id: number,
    data: Partial<CreateCustomerInput>
  ) => Promise<{ success: boolean; error?: string }>;
}

export function EditCustomerModal({
  customer,
  isOpen,
  onClose,
  onSubmit,
}: EditCustomerModalProps) {
  const [formData, setFormData] = useState<CreateCustomerInput>(() => {
    const rawPhone = customer?.phone || "";
    const splitPhones = rawPhone.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean);
    const primaryPhone = splitPhones[0] || "";

    return {
      customerName: customer?.customerName || "",
      companyName: customer?.companyName || "",
      gstNumber: customer?.gstNumber || "",
      contactPerson: customer?.contactPerson || "",
      primaryPersonRole: customer?.primaryPersonRole || "",
      phone: primaryPhone,
      email: customer?.email || "",
      paymentTerms: customer?.paymentTerms || "Cash",
      billingAddress: customer?.billingAddress || "",
      siteAddress: customer?.siteAddress || "",
      notes: customer?.notes || "",
    };
  });

  const [additionalPersons, setAdditionalPersons] = useState<AdditionalPerson[]>(() => {
    if (
      customer?.additionalPersons &&
      Array.isArray(customer.additionalPersons) &&
      customer.additionalPersons.length > 0
    ) {
      return customer.additionalPersons;
    }
    const rawPhone = customer?.phone || "";
    const splitPhones = rawPhone.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean);
    if (splitPhones.length > 1) {
      return splitPhones.slice(1).map((p) => ({ name: "", role: "", phone: p }));
    }
    return [];
  });

  const [emails, setEmails] = useState<string[]>(() => {
    if (!customer?.email) return [""];
    const split = customer.email.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean);
    return split.length > 0 ? split : [""];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen || !customer) return null;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddPerson = () => {
    setAdditionalPersons((prev) => [...prev, { name: "", role: "", phone: "" }]);
  };

  const handlePersonChange = (
    index: number,
    field: keyof AdditionalPerson,
    val: string
  ) => {
    setAdditionalPersons((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const handleRemovePerson = (index: number) => {
    setAdditionalPersons((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddEmail = () => {
    setEmails((prev) => [...prev, ""]);
  };

  const handleEmailChange = (index: number, val: string) => {
    setEmails((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleRemoveEmail = (index: number) => {
    setEmails((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.customerName.trim() && !formData.companyName.trim()) {
      setError("Please provide at least a Customer Name or Company Name");
      return;
    }

    setLoading(true);
    try {
      const cleanPersons = additionalPersons
        .map((p) => ({
          name: p.name?.trim() || "",
          role: p.role?.trim() || undefined,
          phone: p.phone?.trim() || undefined,
        }))
        .filter((p) => p.name || p.phone || p.role);

      const combinedEmail = emails
        .map((e) => e.trim())
        .filter(Boolean)
        .join(", ");

      const res = await onSubmit(customer.id, {
        ...formData,
        phone: formData.phone?.trim() || undefined,
        email: combinedEmail || undefined,
        primaryPersonRole: formData.primaryPersonRole?.trim() || undefined,
        additionalPersons: cleanPersons,
        customerName: formData.customerName.trim() || formData.companyName.trim(),
        companyName: formData.companyName.trim() || formData.customerName.trim(),
      });
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update customer");
      }
    } catch (err) {
      setError((err as Error).message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-customer-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Customer Account Modification
            </span>
            <h2
              id="edit-customer-modal-title"
              className="text-lg font-bold text-slate-900 tracking-tight truncate"
            >
              Edit Customer
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
              {customer.companyName || customer.customerName}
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

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-6 space-y-5 bg-slate-50/40">
            {error && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Section 1: Account Identity, Tax & Commercial Terms */}
            <section
              aria-labelledby="edit-cust-sec-1"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3
                  id="edit-cust-sec-1"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  1. Account Identity, Tax &amp; Commercial Terms
                </h3>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    name="customerName"
                    value={formData.customerName}
                    onChange={handleChange}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Company Name
                  </label>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    placeholder="e.g. Acme Infra Projects Pvt Ltd"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    GST Number
                  </label>
                  <input
                    type="text"
                    name="gstNumber"
                    value={formData.gstNumber || ""}
                    onChange={handleChange}
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-mono uppercase tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all placeholder:font-sans placeholder:normal-case"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Payment Terms
                  </label>
                  <div className="relative">
                    <select
                      name="paymentTerms"
                      value={formData.paymentTerms || "Cash"}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all cursor-pointer"
                    >
                      {formData.paymentTerms &&
                        !["Cash", "Gpay", "Cheque", "Online transfer"].includes(
                          formData.paymentTerms
                        ) && (
                          <option value={formData.paymentTerms}>
                            {formData.paymentTerms}
                          </option>
                        )}
                      <option value="Cash">Cash</option>
                      <option value="Gpay">Gpay</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Online transfer">Online transfer</option>
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Primary Contact & Communication Channels */}
            <section
              aria-labelledby="edit-cust-sec-2"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3
                  id="edit-cust-sec-2"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  2. Primary Contact &amp; Communication Channels
                </h3>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    value={formData.contactPerson || ""}
                    onChange={handleChange}
                    placeholder="e.g. Rajesh Kumar"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Primary Person Role
                  </label>
                  <input
                    type="text"
                    name="primaryPersonRole"
                    value={formData.primaryPersonRole || ""}
                    onChange={handleChange}
                    placeholder="e.g. Site Engineer, Manager, Director"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Contact Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone || ""}
                    onChange={handleChange}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Email Address{emails.length > 1 ? "es" : ""}
                    </label>
                    <button
                      type="button"
                      onClick={handleAddEmail}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#083a60] hover:text-[#0c4a7e] bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md border border-slate-200 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add another email</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {emails.map((em, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="email"
                          value={em}
                          onChange={(e) => handleEmailChange(idx, e.target.value)}
                          placeholder={
                            idx === 0
                              ? "e.g. contact@acmeinfra.com (Primary Email)"
                              : `Secondary Email ${idx + 1}`
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                        />
                        {emails.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveEmail(idx)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                            title="Remove email"
                            aria-label="Remove email"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3: Additional Authorized Contacts */}
            <section
              aria-labelledby="edit-cust-sec-3"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                <h3
                  id="edit-cust-sec-3"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  3. Additional Authorized Contacts
                </h3>
                <button
                  type="button"
                  onClick={handleAddPerson}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#083a60] hover:text-[#0c4a7e] bg-white hover:bg-slate-100 px-2.5 py-1 rounded-md border border-slate-300 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add person</span>
                </button>
              </div>

              <div className="p-4 sm:p-5">
                {additionalPersons.length === 0 ? (
                  <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 text-center text-xs text-slate-500">
                    No additional contacts added. Use &ldquo;Add person&rdquo; above to attach site supervisors or billing contacts.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {additionalPersons.map((person, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 bg-slate-50/70 rounded-lg border border-slate-200 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                            Contact #{idx + 2}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePerson(idx)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            title="Remove person"
                            aria-label={`Remove contact ${idx + 2}`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                              Name
                            </label>
                            <input
                              type="text"
                              value={person.name}
                              onChange={(e) => handlePersonChange(idx, "name", e.target.value)}
                              placeholder="e.g. Amit Sharma"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                              Role
                            </label>
                            <input
                              type="text"
                              value={person.role || ""}
                              onChange={(e) => handlePersonChange(idx, "role", e.target.value)}
                              placeholder="e.g. Site Supervisor"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                              Phone Number
                            </label>
                            <input
                              type="tel"
                              value={person.phone || ""}
                              onChange={(e) => handlePersonChange(idx, "phone", e.target.value)}
                              placeholder="e.g. +91 98765 43211"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Section 4: Registered & Site Addresses & Notes */}
            <section
              aria-labelledby="edit-cust-sec-4"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3
                  id="edit-cust-sec-4"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  4. Registered &amp; Site Addresses &amp; Notes
                </h3>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Billing Address
                  </label>
                  <textarea
                    name="billingAddress"
                    rows={3}
                    value={formData.billingAddress || ""}
                    onChange={handleChange}
                    placeholder="e.g. Plot No. 42, Industrial Area, Phase II, Mumbai 400001"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all resize-y"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Site Address
                  </label>
                  <textarea
                    name="siteAddress"
                    rows={3}
                    value={formData.siteAddress || ""}
                    onChange={handleChange}
                    placeholder="e.g. Metro Line Construction Site, Pillar 104, Mumbai"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all resize-y"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Account Notes
                  </label>
                  <textarea
                    name="notes"
                    rows={2}
                    value={formData.notes || ""}
                    onChange={handleChange}
                    placeholder="Add internal remarks, credit notes, or special instructions..."
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all resize-y"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 px-6 sm:px-7 py-4 border-t border-slate-200 bg-slate-50 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
