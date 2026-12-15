"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, ExternalLink, ChevronDown } from "lucide-react";
import { Generator } from "@/lib/db/schema";
import { CreateGeneratorInput } from "@/app/generators/actions";

interface EditGeneratorModalProps {
  generator: Generator | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    id: number,
    data: Partial<CreateGeneratorInput>
  ) => Promise<{ success: boolean; error?: string; data?: Generator }>;
}

export function EditGeneratorModal({
  generator,
  isOpen,
  onClose,
  onSubmit,
}: EditGeneratorModalProps) {
  const [formData, setFormData] = useState<Partial<CreateGeneratorInput>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (generator && isOpen) {
      setFormData({
        generatorId: generator.generatorId,
        assetId: generator.assetId || "",
        name: generator.name,
        brand: generator.brand || generator.name || "",
        model: generator.model,
        capacityKva: generator.capacityKva,
        manufacturingYear: generator.manufacturingYear || "",
        engineMake: generator.engineMake || "",
        engineNumber: generator.engineNumber || "",
        alternatorMake: generator.alternatorMake || "",
        alternatorNumber: generator.alternatorNumber || "",
        controllerType: generator.controllerType || "",
        serialNumber: generator.serialNumber || "",
        fuelTankLiters: generator.fuelTankLiters ?? undefined,
        purchaseDate: generator.purchaseDate || "",
        purchaseCost: generator.purchaseCost || "",
        currentHours: generator.currentHours ?? 0,
        location: generator.location || "",
        driveLink: generator.driveLink || "",
        status: generator.status || "Available",
        buyingPersonName: generator.buyingPersonName || "",
        buyingPersonPhone: generator.buyingPersonPhone || "",
        sellingPersonName: generator.sellingPersonName || "",
        sellingPersonPhone: generator.sellingPersonPhone || "",
        notes: generator.notes || "",
      });
      setError(null);
    }
  }, [generator, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen || !generator) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "capacityKva" || name === "fuelTankLiters" || name === "currentHours"
          ? value === ""
            ? ""
            : Number(value)
          : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.name?.trim()) {
      setError("Generator Name is required");
      return;
    }
    if (!formData.model?.trim()) {
      setError("Model is required");
      return;
    }
    if (!formData.capacityKva || Number(formData.capacityKva) <= 0) {
      setError("Please enter a valid capacity in kVA");
      return;
    }

    setLoading(true);
    try {
      const res = await onSubmit(generator.id, {
        ...formData,
        brand: formData.name,
      });
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update generator");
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
    >
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Fleet Asset Modification
            </span>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Edit Generator
              </h2>
              <span className="font-mono text-xs font-semibold text-[#083a60] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md tabular-nums">
                {generator.generatorId}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
              {generator.name}
              {generator.model ? ` · ${generator.model}` : ""}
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

            {/* Section 1: Asset Identification & Status */}
            <section
              aria-labelledby="edit-gen-sec-1"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3
                  id="edit-gen-sec-1"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  1. Asset Identification &amp; Status
                </h3>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Generator ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="generatorId"
                    value={formData.generatorId || ""}
                    onChange={handleChange}
                    placeholder="e.g. GEN-001"
                    required
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Assert ID <span className="text-[11px] text-slate-400 font-normal normal-case">(Unique)</span>
                  </label>
                  <input
                    type="text"
                    name="assetId"
                    value={formData.assetId || ""}
                    onChange={handleChange}
                    placeholder="e.g. AST-001"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all placeholder:font-sans"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Generator Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name || ""}
                    onChange={handleChange}
                    placeholder="e.g. Cummins, Perkins, Kirloskar"
                    required
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Capacity (kVA) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="capacityKva"
                      value={formData.capacityKva || ""}
                      onChange={handleChange}
                      placeholder="e.g. 250"
                      required
                      min="0.1"
                      step="any"
                      className="w-full px-3.5 py-2 pr-12 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all placeholder:font-normal"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none">
                      kVA
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Model <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="model"
                    value={formData.model || ""}
                    onChange={handleChange}
                    placeholder="e.g. C250D5"
                    required
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Year of Manufacture
                  </label>
                  <input
                    type="text"
                    name="manufacturingYear"
                    value={formData.manufacturingYear || ""}
                    onChange={handleChange}
                    placeholder="e.g. 2023"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Operational Status
                  </label>
                  <div className="relative">
                    <select
                      name="status"
                      value={formData.status || "Available"}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all cursor-pointer"
                    >
                      <option value="Available">Available</option>
                      <option value="On Rent">On Rent</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Breakdown">Breakdown</option>
                      <option value="Sales">Sales</option>
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  </div>
                  {generator.status === "On Rent" && (
                    <p className="text-[11px] text-[#083a60] font-medium mt-1.5">
                      Auto-updated from active rental orders.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Section 2: Machinery & Component Specifications */}
            <section
              aria-labelledby="edit-gen-sec-2"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3
                  id="edit-gen-sec-2"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  2. Machinery &amp; Component Specifications
                </h3>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Engine Make
                  </label>
                  <input
                    type="text"
                    name="engineMake"
                    value={formData.engineMake || ""}
                    onChange={handleChange}
                    placeholder="e.g. Cummins, Perkins"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Engine Number
                  </label>
                  <input
                    type="text"
                    name="engineNumber"
                    value={formData.engineNumber || ""}
                    onChange={handleChange}
                    placeholder="e.g. ENG-8742910"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all placeholder:font-sans"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Alternator Make
                  </label>
                  <input
                    type="text"
                    name="alternatorMake"
                    value={formData.alternatorMake || ""}
                    onChange={handleChange}
                    placeholder="e.g. Stamford, Leroy Somer"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Alternator Number
                  </label>
                  <input
                    type="text"
                    name="alternatorNumber"
                    value={formData.alternatorNumber || ""}
                    onChange={handleChange}
                    placeholder="e.g. ALT-562134"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all placeholder:font-sans"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Controller Type
                  </label>
                  <input
                    type="text"
                    name="controllerType"
                    value={formData.controllerType || ""}
                    onChange={handleChange}
                    placeholder="e.g. Deep Sea 7320, PowerCommand 1.1"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Fuel Tank (L)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="fuelTankLiters"
                      value={formData.fuelTankLiters || ""}
                      onChange={handleChange}
                      placeholder="e.g. 500"
                      min="0"
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none">
                      L
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Serial Number
                  </label>
                  <input
                    type="text"
                    name="serialNumber"
                    value={formData.serialNumber || ""}
                    onChange={handleChange}
                    placeholder="e.g. SN-2023-8941"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all placeholder:font-sans"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Drive Link
                    </label>
                    {formData.driveLink && (
                      <a
                        href={formData.driveLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#083a60] hover:underline inline-flex items-center gap-1 font-semibold"
                      >
                        Open Link <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    name="driveLink"
                    value={formData.driveLink || ""}
                    onChange={handleChange}
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>
              </div>
            </section>

            {/* Section 3: Procurement, Baseline Hours & Yard Custody */}
            <section
              aria-labelledby="edit-gen-sec-3"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3
                  id="edit-gen-sec-3"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  3. Procurement, Baseline Hours &amp; Yard Custody
                </h3>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    name="purchaseDate"
                    value={formData.purchaseDate || ""}
                    onChange={handleChange}
                    placeholder="YYYY-MM-DD"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Purchase Cost (₹)
                  </label>
                  <input
                    type="number"
                    name="purchaseCost"
                    value={formData.purchaseCost || ""}
                    onChange={handleChange}
                    placeholder="e.g. 450000"
                    min="0"
                    step="0.01"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Purchased Running Hours
                  </label>
                  <input
                    type="number"
                    name="currentHours"
                    value={formData.currentHours !== undefined ? formData.currentHours : 0}
                    onChange={handleChange}
                    placeholder="e.g. 1250"
                    min="0"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all placeholder:font-sans"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Purchased Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location || ""}
                    onChange={handleChange}
                    placeholder="e.g. Main Yard / Warehouse"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>
              </div>
            </section>

            {/* Section 4: Buying & Selling Contacts & Operational Notes */}
            <section
              aria-labelledby="edit-gen-sec-4"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3
                  id="edit-gen-sec-4"
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                >
                  4. Buying &amp; Selling Contacts &amp; Notes
                </h3>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Buying Person Name
                  </label>
                  <input
                    type="text"
                    name="buyingPersonName"
                    value={formData.buyingPersonName || ""}
                    onChange={handleChange}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Buying Person Mobile
                  </label>
                  <input
                    type="tel"
                    name="buyingPersonPhone"
                    value={formData.buyingPersonPhone || ""}
                    onChange={handleChange}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Selling Person Name
                  </label>
                  <input
                    type="text"
                    name="sellingPersonName"
                    value={formData.sellingPersonName || ""}
                    onChange={handleChange}
                    placeholder="e.g. Suresh Patel"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Selling Person Mobile
                  </label>
                  <input
                    type="tel"
                    name="sellingPersonPhone"
                    value={formData.sellingPersonPhone || ""}
                    onChange={handleChange}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60]/20 focus:border-[#083a60] transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Operational Notes
                  </label>
                  <textarea
                    name="notes"
                    rows={3}
                    value={formData.notes || ""}
                    onChange={handleChange}
                    placeholder="Add internal notes, inspection remarks, or special instructions..."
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
