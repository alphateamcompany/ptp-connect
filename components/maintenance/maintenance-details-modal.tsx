"use client";

import React, { useEffect } from "react";
import {
  X,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { MaintenanceRecord, Generator } from "@/lib/db/schema";

interface MaintenanceDetailsModalProps {
  record: MaintenanceRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleteClick?: (record: MaintenanceRecord) => void;
  generator?: Generator | null;
}

function formatRupee(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

function formatServiceDate(dateStr: string): string {
  if (!dateStr) return "-";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split("/").map(Number);
    const date = new Date(year, month - 1, day);
    if (!isNaN(date.getTime())) {
      const monthName = date.toLocaleDateString("en-GB", { month: "short" });
      return `${day} ${monthName} ${year}`;
    }
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (!isNaN(date.getTime())) {
      const monthName = date.toLocaleDateString("en-GB", { month: "short" });
      return `${day} ${monthName} ${year}`;
    }
  }
  return dateStr;
}

export function MaintenanceDetailsModal({
  record,
  isOpen,
  onClose,
  onDeleteClick,
  generator,
}: MaintenanceDetailsModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !record) return null;

  const serviceTypes = record.serviceType
    ? record.serviceType
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const pdfUrl = record.pdfLink
    ? record.pdfLink.startsWith("http://") || record.pdfLink.startsWith("https://")
      ? record.pdfLink
      : `https://${record.pdfLink}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="maintenance-details-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Fleet Service Record
            </span>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="maintenance-details-title"
                className="text-lg font-bold text-slate-900 tracking-tight"
              >
                {record.generatorName}
              </h2>
              {generator?.capacityKva && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                  {parseFloat(String(generator.capacityKva))} kVA
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500 mt-1 tabular-nums">
              Service Date: {formatServiceDate(record.serviceDate)}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onDeleteClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDeleteClick(record);
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title="Delete Record"
                aria-label="Delete Record"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="px-6 sm:px-7 py-6 overflow-y-auto space-y-5 text-sm bg-slate-50/40">
          {/* Service Types */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Service Types Performed
              </h3>
            </div>
            <div className="px-4 sm:px-5 py-3.5 flex flex-wrap gap-2">
              {serviceTypes.length > 0 ? (
                serviceTypes.map((type, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                  >
                    {type}
                  </span>
                ))
              ) : (
                <span className="text-slate-400 text-xs">No service type specified</span>
              )}
            </div>
          </section>

          {/* Details Grid */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Cost &amp; Meter Telemetry
              </h3>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200">
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Total Cost
                </dt>
                <dd className="text-base font-bold text-slate-900 mt-1 tabular-nums">
                  {formatRupee(record.cost)}
                </dd>
              </div>

              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Technician
                </dt>
                <dd className="text-sm font-semibold text-slate-900 mt-1 truncate">
                  {record.technician || "—"}
                </dd>
              </div>

              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Hours at Service
                </dt>
                <dd className="text-sm font-mono font-semibold text-slate-900 mt-1 tabular-nums">
                  {record.hoursAtService ? `${record.hoursAtService} hrs` : "0 hrs"}
                </dd>
              </div>

              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Next Service Due
                </dt>
                <dd className="text-sm font-mono font-semibold text-slate-900 mt-1 tabular-nums">
                  {record.nextServiceHours ? `${record.nextServiceHours} hrs` : "—"}
                </dd>
              </div>
            </dl>
          </section>

          {/* Generator Fleet Status */}
          <div className="px-4 py-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between text-xs">
            <span className="text-[10px] uppercase tracking-[0.08em] text-slate-500 font-semibold">
              Generator Status Update
            </span>
            {record.markAvailable ? (
              <span className="font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200">
                Marked as Available
              </span>
            ) : (
              <span className="font-medium text-slate-500">
                Status unchanged
              </span>
            )}
          </div>

          {/* Attached Document (PDF Link) */}
          {pdfUrl && (
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Attached Document
                </h3>
              </div>
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    Service Report / Invoice PDF
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {record.pdfLink}
                  </p>
                </div>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-xs font-semibold shadow-2xs transition-colors shrink-0 cursor-pointer"
                >
                  <span>Open PDF</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </section>
          )}

          {/* Notes */}
          {record.notes && (
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Service Notes
                </h3>
              </div>
              <p className="px-4 sm:px-5 py-3.5 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                {record.notes}
              </p>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 sm:px-7 py-4 border-t border-slate-200 bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
