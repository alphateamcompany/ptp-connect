"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Calendar, ChevronDown, Loader2 } from "lucide-react";
import { Generator } from "@/lib/db/schema";
import { CreateMaintenanceRecordInput } from "@/app/maintenance/actions";
import { cn } from "@/lib/utils";

interface LogMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  generators: Generator[];
  onSubmit: (
    data: CreateMaintenanceRecordInput
  ) => Promise<{ success: boolean; error?: string }>;
}

function getTodayFormatted(): string {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

const SERVICE_TYPES = [
  "Oil Change",
  "Filter Replacement",
  "General Service",
  "Major Overhaul",
  "Electrical Repair",
  "Battery Replacement",
  "Coolant Flush",
  "Inspection",
  "Other",
];

export function LogMaintenanceModal({
  isOpen,
  onClose,
  generators,
  onSubmit,
}: LogMaintenanceModalProps) {
  const [selectedGeneratorId, setSelectedGeneratorId] = useState<number | null>(null);
  const [generatorName, setGeneratorName] = useState("");
  const [selectedServiceTypes, setSelectedServiceTypes] = useState<string[]>([]);
  const [serviceDate, setServiceDate] = useState(getTodayFormatted());
  const [technician, setTechnician] = useState("");
  const [cost, setCost] = useState("0");
  const [hoursAtService, setHoursAtService] = useState("0");
  const [nextServiceHours, setNextServiceHours] = useState("0");
  const [pdfLink, setPdfLink] = useState("");
  const [notes, setNotes] = useState("");
  const [markAvailable, setMarkAvailable] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hiddenDateRef = useRef<HTMLInputElement>(null);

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

  const handleGeneratorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const genId = Number(e.target.value);
    if (!genId) {
      setSelectedGeneratorId(null);
      setGeneratorName("");
      return;
    }

    const gen = generators.find((g) => g.id === genId);
    if (gen) {
      setSelectedGeneratorId(gen.id);
      setGeneratorName(gen.name);
      if (gen.currentHours && (!hoursAtService || hoursAtService === "0")) {
        setHoursAtService(String(gen.currentHours));
        setNextServiceHours(String(gen.currentHours + 250));
      }
    }
  };

  const handleServiceTypeToggle = (type: string) => {
    setSelectedServiceTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleNativeDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value; // YYYY-MM-DD
    if (val) {
      const [y, m, d] = val.split("-");
      setServiceDate(`${d}/${m}/${y}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!generatorName.trim()) {
      setError("Please select a generator");
      return;
    }
    if (selectedServiceTypes.length === 0) {
      setError("Please select at least one service type");
      return;
    }
    if (!serviceDate.trim()) {
      setError("Please select a service date");
      return;
    }

    setLoading(true);
    try {
      const res = await onSubmit({
        generatorId: selectedGeneratorId,
        generatorName: generatorName.trim(),
        serviceType: selectedServiceTypes.join(", "),
        serviceDate: serviceDate.trim(),
        technician: technician.trim() || undefined,
        cost: Math.max(0, parseFloat(cost) || 0),
        hoursAtService: Math.max(0, parseInt(hoursAtService, 10) || 0),
        nextServiceHours: Math.max(0, parseInt(nextServiceHours, 10) || 0),
        notes: notes.trim() || undefined,
        markAvailable,
        pdfLink: pdfLink.trim() || undefined,
      });

      if (res.success) {
        setSelectedGeneratorId(null);
        setGeneratorName("");
        setSelectedServiceTypes([]);
        setServiceDate(getTodayFormatted());
        setTechnician("");
        setCost("0");
        setHoursAtService("0");
        setNextServiceHours("0");
        setPdfLink("");
        setNotes("");
        setMarkAvailable(false);
        setError(null);
        onClose();
      } else {
        setError(res.error || "Failed to save maintenance record");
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
      aria-labelledby="log-maintenance-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 my-auto flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Fleet Servicing Entry
            </span>
            <h2
              id="log-maintenance-title"
              className="text-lg font-bold text-slate-900 tracking-tight"
            >
              Log Maintenance
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Record service intervention, cost allocation, and meter reading schedule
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

        {/* Modal Form */}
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

            {/* Section 1: Asset & Service Schedule */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Asset &amp; Service Date
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Generator <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={selectedGeneratorId || ""}
                      onChange={handleGeneratorChange}
                      className="w-full appearance-none px-3.5 py-2 pr-10 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all cursor-pointer"
                    >
                      <option value="">Select generator</option>
                      {generators.map((gen) => {
                        const capNum = gen.capacityKva
                          ? parseFloat(String(gen.capacityKva))
                          : NaN;
                        const capText =
                          !isNaN(capNum) && capNum > 0 ? ` (${capNum} kVA)` : "";
                        return (
                          <option key={gen.id} value={gen.id}>
                            {gen.name}{capText}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  </div>
                  {selectedGeneratorId && (() => {
                    const selectedGen = generators.find((g) => g.id === selectedGeneratorId);
                    const capNum = selectedGen?.capacityKva
                      ? parseFloat(String(selectedGen.capacityKva))
                      : NaN;
                    if (!isNaN(capNum) && capNum > 0) {
                      return (
                        <p className="text-[11px] font-medium text-slate-500 mt-1 tabular-nums">
                          Capacity: <span className="font-semibold text-slate-700">{capNum} kVA</span>
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Service Date <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={serviceDate}
                      onChange={(e) => setServiceDate(e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full pl-3.5 pr-10 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => hiddenDateRef.current?.showPicker?.()}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                      aria-label="Pick date"
                    >
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <input
                      ref={hiddenDateRef}
                      type="date"
                      onChange={handleNativeDateChange}
                      className="sr-only"
                      tabIndex={-1}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Service Types */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Service Scope <span className="text-rose-500">*</span>
                </h3>
                {selectedServiceTypes.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 tabular-nums">
                      {selectedServiceTypes.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedServiceTypes([])}
                      className="text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SERVICE_TYPES.map((type, idx) => {
                  const isChecked = selectedServiceTypes.includes(type);
                  const isLastOdd =
                    idx === SERVICE_TYPES.length - 1 &&
                    SERVICE_TYPES.length % 2 !== 0;
                  return (
                    <label
                      key={type}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs sm:text-sm cursor-pointer select-none transition-all",
                        isLastOdd ? "sm:col-span-2" : "",
                        isChecked
                          ? "bg-slate-50 border-[#083a60] text-slate-900 font-semibold ring-1 ring-[#083a60]"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleServiceTypeToggle(type)}
                        className="w-4 h-4 rounded border-slate-300 text-[#083a60] accent-[#083a60] focus:ring-[#083a60] cursor-pointer shrink-0"
                      />
                      <span>{type}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Section 3: Cost, Technician & Meter Readings */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Cost, Technician &amp; Meter Readings
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Technician / Vendor
                  </label>
                  <input
                    type="text"
                    value={technician}
                    onChange={(e) => setTechnician(e.target.value)}
                    placeholder="e.g. Suresh Maintenance Works"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Total Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Hours at Service
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={hoursAtService}
                    onChange={(e) => setHoursAtService(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Next Service Due (hrs)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={nextServiceHours}
                    onChange={(e) => setNextServiceHours(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Documentation & Fleet Status */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Documentation &amp; Fleet Status
                </h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Service Report / Invoice PDF Link
                </label>
                <input
                  type="url"
                  value={pdfLink}
                  onChange={(e) => setPdfLink(e.target.value)}
                  placeholder="https://drive.google.com/... (link to invoice or service report)"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Mobil Delvac engine oil and filter replaced, load tested ok"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all resize-y"
                />
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <div className="flex flex-col pr-4">
                  <span className="text-xs font-semibold text-slate-900">
                    Mark generator as Available
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    Set fleet unit status back to Available after service completion
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={markAvailable}
                  onClick={() => setMarkAvailable(!markAvailable)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:ring-offset-2 ${
                    markAvailable ? "bg-[#083a60]" : "bg-slate-300"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      markAvailable ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons Footer */}
          <div className="flex items-center justify-end gap-3 px-6 sm:px-7 py-4 border-t border-slate-200 bg-white shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Record</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
