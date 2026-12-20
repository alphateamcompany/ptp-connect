"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, ChevronDown } from "lucide-react";
import { CreateInventoryInput, getNextPartNumber } from "@/app/inventory/actions";

interface AddInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInventoryInput) => Promise<{ success: boolean; error?: string }>;
  generatorOptions: string[];
}

const CATEGORIES = [
  { label: "Filters", prefix: "FLT" },
  { label: "Belts & Pulleys", prefix: "BLT" },
  { label: "Electrical", prefix: "ELC" },
  { label: "Coolant & Lubes", prefix: "LUB" },
  { label: "Batteries", prefix: "BAT" },
  { label: "Fuel System", prefix: "FUL" },
  { label: "Alternator Parts", prefix: "ALT" },
  { label: "Engine Components", prefix: "ENG" },
  { label: "General Hardware", prefix: "GEN" },
];

const COMMON_LOCATIONS = [
  "Chennai Main Warehouse",
  "OMR Site Store",
  "Guindy Central Workshop",
  "Ambattur Hub",
  "Sriperumbudur Site Store",
];

export function AddInventoryModal({
  isOpen,
  onClose,
  onSubmit,
  generatorOptions,
}: AddInventoryModalProps) {
  const [formData, setFormData] = useState<CreateInventoryInput>({
    partNumber: "",
    partName: "",
    model: "",
    category: "Filters",
    compatibleGenerator: "",
    qtyAvailable: 10,
    reorderLevel: 5,
    unitCost: 0,
    location: "Chennai Main Warehouse",
    status: "Auto",
    notes: "",
  });

  const [customGenerator, setCustomGenerator] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [customLocation, setCustomLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-generate next part number on category change or mount
  useEffect(() => {
    if (!isOpen) return;

    async function fetchNextCode() {
      const catObj = CATEGORIES.find((c) => c.label === formData.category);
      const prefix = catObj ? catObj.prefix : "PRT";
      const nextCode = await getNextPartNumber(prefix);
      setFormData((prev) => {
        // Only set if partNumber is empty or was previously auto-formatted
        if (!prev.partNumber || prev.partNumber.startsWith("PPD-")) {
          return { ...prev, partNumber: nextCode };
        }
        return prev;
      });
    }

    fetchNextCode();
  }, [isOpen, formData.category]);

  // Keyboard shortcut ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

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

  const handleCategorySelect = (catLabel: string) => {
    setFormData((prev) => ({ ...prev, category: catLabel }));
  };

  // Preview computed status
  const qty = Number(formData.qtyAvailable) || 0;
  const reorder = Number(formData.reorderLevel) || 0;
  let previewStatus = "In Stock";
  if (formData.status && formData.status !== "Auto") {
    previewStatus = formData.status;
  } else if (qty <= 0) {
    previewStatus = "Out of Stock";
  } else if (qty <= reorder) {
    previewStatus = "Low Stock";
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalCategory =
      formData.category === "Other" && customCategory.trim()
        ? customCategory.trim()
        : formData.category;

    const finalGenerator =
      formData.compatibleGenerator === "Other" && customGenerator.trim()
        ? customGenerator.trim()
        : formData.compatibleGenerator;

    const finalLocation =
      formData.location === "Other" && customLocation.trim()
        ? customLocation.trim()
        : formData.location;

    if (!formData.partNumber.trim()) {
      setError("Please provide a Part Number.");
      return;
    }
    if (!formData.partName.trim()) {
      setError("Please provide a Part Name.");
      return;
    }
    if (!finalGenerator || !finalGenerator.trim()) {
      setError("Please specify the Compatible Generator.");
      return;
    }

    setLoading(true);
    try {
      const res = await onSubmit({
        ...formData,
        partNumber: formData.partNumber.trim().toUpperCase(),
        partName: formData.partName.trim(),
        model: formData.model?.trim() || null,
        category: finalCategory,
        compatibleGenerator: finalGenerator.trim(),
        location: finalLocation?.trim() || "Chennai Main Warehouse",
        qtyAvailable: Number(formData.qtyAvailable) || 0,
        reorderLevel: Number(formData.reorderLevel) || 0,
        unitCost: Number(formData.unitCost) || 0,
      });

      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to add inventory item.");
      }
    } catch (err) {
      setError((err as Error).message || "An unexpected error occurred.");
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
      aria-labelledby="add-inventory-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Warehouse Catalog Registration
            </span>
            <h2
              id="add-inventory-modal-title"
              className="text-lg font-bold text-slate-900 tracking-tight"
            >
              Add New Inventory Item
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Register a new spare part, stock threshold, and generator compatibility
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
          className="flex flex-col flex-1 min-h-0 overflow-hidden text-slate-800"
        >
          <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-6 space-y-5 bg-slate-50/40">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Section 1: Part Identification & Compatibility */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Part Identification &amp; Compatibility
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Part Number <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        const catObj = CATEGORIES.find((c) => c.label === formData.category);
                        const prefix = catObj ? catObj.prefix : "PRT";
                        const next = await getNextPartNumber(prefix);
                        setFormData((prev) => ({ ...prev, partNumber: next }));
                      }}
                      className="text-[11px] font-semibold text-[#083a60] hover:underline cursor-pointer"
                      title="Generate next sequence number"
                    >
                      Auto-generate
                    </button>
                  </div>
                  <input
                    type="text"
                    name="partNumber"
                    required
                    value={formData.partNumber}
                    onChange={handleChange}
                    placeholder="e.g. PPD-FLT-001"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 font-mono text-sm uppercase tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Part Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="partName"
                    required
                    value={formData.partName}
                    onChange={handleChange}
                    placeholder="e.g. Diesel Oil Filter, Fuel Filter"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Model / Part Spec (Optional)
                  </label>
                  <input
                    type="text"
                    name="model"
                    value={formData.model || ""}
                    onChange={handleChange}
                    placeholder="e.g. LF9009, SX460, FS1212"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="category"
                      value={formData.category}
                      onChange={(e) => handleCategorySelect(e.target.value)}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all cursor-pointer"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.label} value={cat.label}>
                          {cat.label}
                        </option>
                      ))}
                      <option value="Other">Other / Custom</option>
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  </div>
                  {formData.category === "Other" && (
                    <input
                      type="text"
                      placeholder="e.g. Electrical Components"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="mt-2 w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]"
                    />
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Compatible Generator <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="compatibleGenerator"
                      value={formData.compatibleGenerator}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all cursor-pointer"
                    >
                      <option value="">Select compatible generator...</option>
                      {generatorOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      <option value="Other">Other / Custom</option>
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  </div>
                  {formData.compatibleGenerator === "Other" && (
                    <input
                      type="text"
                      placeholder="e.g. Cummins 250 kVA, Perkins 125 kVA"
                      value={customGenerator}
                      onChange={(e) => setCustomGenerator(e.target.value)}
                      className="mt-2 w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Section 2: Stock Levels, Valuation & Location */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Stock Levels, Cost &amp; Warehouse Location
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Qty Available <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    name="qtyAvailable"
                    value={formData.qtyAvailable}
                    onChange={handleChange}
                    placeholder="e.g. 25"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Reorder Level <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    name="reorderLevel"
                    value={formData.reorderLevel}
                    onChange={handleChange}
                    placeholder="e.g. 5"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Triggers &quot;Low Stock&quot; alert at or below threshold
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Unit Cost (₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-sm">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      name="unitCost"
                      value={formData.unitCost}
                      onChange={handleChange}
                      placeholder="0.00"
                      className="w-full pl-8 pr-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Warehouse Location <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all cursor-pointer"
                    >
                      {COMMON_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                      <option value="Other">Other / Custom</option>
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  </div>
                  {formData.location === "Other" && (
                    <input
                      type="text"
                      placeholder="e.g. Warehouse Bay 3, Shelf B"
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      className="mt-2 w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60]"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: Status & Storage Notes */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Stock Classification &amp; Notes
                </h3>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">
                    Stock Status
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Auto-calculated from Qty Available ({qty}) vs Reorder Level ({reorder})
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <select
                    name="status"
                    value={formData.status || "Auto"}
                    onChange={handleChange}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-medium cursor-pointer"
                  >
                    <option value="Auto">Auto ({previewStatus})</option>
                    <option value="In Stock">In Stock</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>

                  {previewStatus === "In Stock" && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      In Stock
                    </span>
                  )}
                  {previewStatus === "Low Stock" && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                      Low Stock
                    </span>
                  )}
                  {previewStatus === "Out of Stock" && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                      Out of Stock
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Notes &amp; Storage Details (Optional)
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  value={formData.notes || ""}
                  onChange={handleChange}
                  placeholder="e.g. Shelf A-3, Rack 2, OEM specification details..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all resize-y placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Modal Footer */}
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
                  Saving...
                </>
              ) : (
                "Add Inventory Item"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
