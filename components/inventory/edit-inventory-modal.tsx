"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { InventoryItem } from "@/lib/db/schema";
import { CreateInventoryInput } from "@/app/inventory/actions";

interface EditInventoryModalProps {
  item: InventoryItem;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (id: number, data: Partial<CreateInventoryInput>) => Promise<{ success: boolean; error?: string }>;
  generatorOptions: string[];
}

const CATEGORIES = [
  "Filters",
  "Belts & Pulleys",
  "Electrical",
  "Coolant & Lubes",
  "Batteries",
  "Fuel System",
  "Alternator Parts",
  "Engine Components",
  "General Hardware",
];

const COMMON_LOCATIONS = [
  "Chennai Main Warehouse",
  "OMR Site Store",
  "Guindy Central Workshop",
  "Ambattur Hub",
  "Sriperumbudur Site Store",
];

export function EditInventoryModal({
  item,
  isOpen,
  onClose,
  onSubmit,
  generatorOptions,
}: EditInventoryModalProps) {
  const [formData, setFormData] = useState<CreateInventoryInput>({
    partNumber: item.partNumber,
    partName: item.partName,
    model: item.model || "",
    category: item.category,
    compatibleGenerator: item.compatibleGenerator,
    qtyAvailable: item.qtyAvailable,
    reorderLevel: item.reorderLevel,
    unitCost: item.unitCost,
    location: item.location,
    status: item.status,
    notes: item.notes || "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prevItem, setPrevItem] = useState(item);
  if (prevItem !== item) {
    setPrevItem(item);
    setFormData({
      partNumber: item.partNumber,
      partName: item.partName,
      model: item.model || "",
      category: item.category,
      compatibleGenerator: item.compatibleGenerator,
      qtyAvailable: item.qtyAvailable,
      reorderLevel: item.reorderLevel,
      unitCost: item.unitCost,
      location: item.location,
      status: item.status,
      notes: item.notes || "",
    });
  }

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

    if (!formData.partNumber.trim()) {
      setError("Part Number is required.");
      return;
    }
    if (!formData.partName.trim()) {
      setError("Part Name is required.");
      return;
    }

    setLoading(true);
    try {
      const res = await onSubmit(item.id, {
        partNumber: formData.partNumber.trim().toUpperCase(),
        partName: formData.partName.trim(),
        model: formData.model?.trim() || null,
        category: formData.category.trim(),
        compatibleGenerator: formData.compatibleGenerator.trim(),
        qtyAvailable: Number(formData.qtyAvailable) || 0,
        reorderLevel: Number(formData.reorderLevel) || 0,
        unitCost: Number(formData.unitCost) || 0,
        location: formData.location?.trim() || "Chennai Main Warehouse",
        status: formData.status,
        notes: formData.notes?.trim() || null,
      });

      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update item.");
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
      aria-labelledby="edit-inventory-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Warehouse Catalog Update
            </span>
            <h2
              id="edit-inventory-modal-title"
              className="text-lg font-bold text-slate-900 tracking-tight"
            >
              Edit Inventory Item
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5 tabular-nums">
              Update stock levels, reorder thresholds, or specifications for{" "}
              <span className="font-mono font-semibold text-slate-700">{item.partNumber}</span>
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

            {/* Section 1: Part Identification */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Part Identification &amp; Compatibility
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Part Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="partNumber"
                    required
                    value={formData.partNumber}
                    onChange={handleChange}
                    placeholder="e.g. PPD-FLT-001"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 font-mono text-sm uppercase tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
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
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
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
                    Category
                  </label>
                  <input
                    type="text"
                    list="category-suggestions"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    placeholder="e.g. Filters, Electrical"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                  <datalist id="category-suggestions">
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Compatible Generator
                  </label>
                  <input
                    type="text"
                    list="generator-suggestions"
                    name="compatibleGenerator"
                    value={formData.compatibleGenerator}
                    onChange={handleChange}
                    placeholder="e.g. Cummins 250 kVA, Perkins 125 kVA"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                  <datalist id="generator-suggestions">
                    {generatorOptions.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>

            {/* Section 2: Stock Levels & Cost */}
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
                    Location <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    list="location-suggestions"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g. Main Yard / Warehouse"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                  <datalist id="location-suggestions">
                    {COMMON_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>

            {/* Section 3: Status Override & Notes */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Stock Classification &amp; Notes
                </h3>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">
                    Status Override
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Current computed status: {previewStatus}
                  </span>
                </div>
                <select
                  name="status"
                  value={formData.status || "Auto"}
                  onChange={handleChange}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-medium cursor-pointer"
                >
                  <option value="Auto">Auto (Calculated)</option>
                  <option value="In Stock">In Stock</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Notes
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  value={formData.notes || ""}
                  onChange={handleChange}
                  placeholder="e.g. Shelf A-3, Rack 2, OEM specification details..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all resize-y"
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
                "Update Part"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
