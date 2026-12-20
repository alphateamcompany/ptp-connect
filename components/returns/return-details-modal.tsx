"use client";

import React from "react";
import {
  X,
  Printer,
  Pencil,
  Trash2,
} from "lucide-react";
import { ReturnRecord } from "@/lib/db/schema";

interface ReturnDetailsModalProps {
  returnRecord: ReturnRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleteClick: (record: ReturnRecord) => void;
  onEditClick?: (record: ReturnRecord) => void;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  if (/^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/.test(dateStr)) return dateStr;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split("/");
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    return `${day} ${months[parseInt(month, 10) - 1]} ${year}`;
  }
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = String(date.getDate()).padStart(2, "0");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function ReturnDetailsModal({
  returnRecord,
  isOpen,
  onClose,
  onDeleteClick,
  onEditClick,
}: ReturnDetailsModalProps) {
  if (!isOpen || !returnRecord) return null;

  const handlePrint = () => {
    window.print();
  };

  const runHours =
    returnRecord.closingHours && returnRecord.startingHours !== undefined && returnRecord.startingHours !== null
      ? Math.max(0, returnRecord.closingHours - returnRecord.startingHours)
      : 0;

  const isReturned = Boolean(
    returnRecord.closingDate ||
    (returnRecord.closingHours && returnRecord.closingHours > 0) ||
    returnRecord.status === "Returned"
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200 print:p-0 print:bg-white"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="transport-details-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col print:max-h-none print:shadow-none print:border-none">
        {/* Header Bar */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 bg-white print:hidden">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Equipment Transport &amp; Handover Record
            </span>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="transport-details-title"
                className="font-mono text-lg font-bold text-slate-900 tracking-tight tabular-nums"
              >
                {returnRecord.orderNumber}
              </h2>
              {isReturned ? (
                <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Returned
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  Dispatched
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500 mt-1 tabular-nums">
              Logged on{" "}
              {returnRecord.createdAt
                ? new Date(returnRecord.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })
                : "—"}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onEditClick && (
              <button
                onClick={() => {
                  onClose();
                  onEditClick(returnRecord);
                }}
                type="button"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                title="Edit Record"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Edit</span>
              </button>
            )}
            <button
              onClick={handlePrint}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              title="Print Transport Slip"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Print Slip</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Close modal"
              aria-label="Close"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto px-6 sm:px-7 py-6 space-y-5 bg-slate-50/40">
          {/* Customer & Generator Summary Grid */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block">
                Contracting Party &amp; Assigned Equipment
              </span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200">
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Customer &amp; Site
                </dt>
                <dd className="mt-1">
                  <div className="font-semibold text-slate-900 text-sm">
                    {returnRecord.customerName}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {returnRecord.siteLocation}
                  </div>
                </dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Generator Equipment
                </dt>
                <dd className="mt-1">
                  <div className="font-semibold text-slate-900 text-sm">
                    {returnRecord.generatorCode}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {returnRecord.generatorCapacity
                      ? `Capacity: ${returnRecord.generatorCapacity}`
                      : `Order Ref: ${returnRecord.orderNumber}`}
                  </div>
                </dd>
              </div>
            </dl>
          </section>

          {/* Outward Journey (Dispatch / Start) */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block">
                Outward Journey &mdash; Dispatch (Start)
              </span>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200">
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Start Date
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 text-sm tabular-nums">
                  {formatDate(returnRecord.startDate)}
                </dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Starting Hours
                </dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900 text-sm tabular-nums">
                  {(returnRecord.startingHours ?? 0).toLocaleString()} hrs
                </dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Driver Name
                </dt>
                <dd className="mt-1 font-medium text-slate-800 text-sm">
                  {returnRecord.driverName || "—"}
                </dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Vehicle No.
                </dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900 text-sm tabular-nums">
                  {returnRecord.vehicleNumber || "—"}
                </dd>
              </div>
            </dl>
          </section>

          {/* Inward Journey (Return / Closing) */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block">
                Inward Journey &mdash; Return (Closing)
              </span>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200">
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Closing Date
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 text-sm tabular-nums">
                  {formatDate(returnRecord.closingDate || returnRecord.returnDate)}
                </dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Closing Hours
                </dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900 text-sm tabular-nums">
                  {(returnRecord.closingHours || 0).toLocaleString()} hrs
                </dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Driver Name
                </dt>
                <dd className="mt-1 font-medium text-slate-800 text-sm">
                  {returnRecord.returnDriverName || "—"}
                </dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Vehicle No.
                </dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900 text-sm tabular-nums">
                  {returnRecord.returnVehicleNumber || "—"}
                </dd>
              </div>
            </dl>
          </section>

          {/* Utilization summary */}
          {runHours > 0 && (
            <div className="px-4 py-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                Total Running Hours on Site
              </span>
              <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                {runHours.toLocaleString()} hrs
              </span>
            </div>
          )}

          {/* Notes Section */}
          {returnRecord.notes && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block">
                  Transport &amp; Handover Remarks
                </span>
              </div>
              <p className="px-4 sm:px-5 py-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                {returnRecord.notes}
              </p>
            </section>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 sm:px-7 py-4 border-t border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDeleteClick(returnRecord);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete Record</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export const TransportDetailsModal = ReturnDetailsModal;
