"use client";

import React, { useState } from "react";
import {
  X,
  Printer,
  Pencil,
  CheckCircle2,
  Trash2,
  Loader2,
} from "lucide-react";
import { RentalOrder } from "@/lib/db/schema";
import { SidePanel, useSidePanelClose } from "@/components/ui/side-panel";

interface RentalOrderDetailsModalProps {
  order: RentalOrder | null;
  isOpen: boolean;
  onClose: () => void;
  onMarkCompleted: (id: number) => Promise<void>;
  onDeleteClick: (order: RentalOrder) => void;
  onEditClick?: (order: RentalOrder) => void;
  canManage?: boolean;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "—";
  if (/^\d{2}\s+[A-Za-z]{3}\s+\d{4}$/.test(dateStr)) return dateStr;

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;

  const day = String(date.getDate()).padStart(2, "0");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

function getRateLabel(rentalType?: string | null): string {
  const type = rentalType?.trim().toLowerCase();
  if (type === "monthly") return "Monthly Rate";
  if (type === "weekly") return "Weekly Rate";
  return "Daily Rate";
}

function getRateUnit(rentalType?: string | null): string {
  const type = rentalType?.trim().toLowerCase();
  if (type === "monthly") return "month";
  if (type === "weekly") return "week";
  return "day";
}

export function RentalOrderDetailsModal({
  order,
  isOpen,
  onClose,
  onMarkCompleted,
  onDeleteClick,
  onEditClick,
  canManage = true,
}: RentalOrderDetailsModalProps) {
  const [isCompleting, setIsCompleting] = useState(false);

  if (!isOpen || !order) return null;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      disableClose={isCompleting}
      ariaLabelledBy="rental-details-title"
      className="sm:max-w-2xl"
    >
      <RentalOrderDetailsContent
        order={order}
        isCompleting={isCompleting}
        setIsCompleting={setIsCompleting}
        onClose={onClose}
        onMarkCompleted={onMarkCompleted}
        onDeleteClick={onDeleteClick}
        onEditClick={onEditClick}
        canManage={canManage}
      />
    </SidePanel>
  );
}

function RentalOrderDetailsContent({
  order,
  isCompleting,
  setIsCompleting,
  onClose,
  onMarkCompleted,
  onDeleteClick,
  onEditClick,
  canManage = true,
}: Omit<RentalOrderDetailsModalProps, "isOpen" | "order"> & {
  order: RentalOrder;
  isCompleting: boolean;
  setIsCompleting: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const requestClose = useSidePanelClose();
  const handleClose = requestClose ?? onClose;

  const isActive = order.status?.toLowerCase() === "active";
  const isCompleted = order.status?.toLowerCase() === "completed";

  const handleComplete = async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      await onMarkCompleted(order.id);
      handleClose();
    } finally {
      setIsCompleting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-white print:h-auto">
      {/* Header Bar */}
      <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0 print:hidden">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Rental Agreement Record
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <h1
              id="rental-details-title"
              className="font-mono text-lg font-bold text-slate-900 tracking-tight"
            >
              {order.orderNumber}
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                isCompleted
                  ? "bg-slate-100 text-slate-700 border-slate-200"
                  : "bg-blue-50 text-blue-700 border-blue-200"
              }`}
            >
              {isCompleted ? "Completed" : "Active"}
            </span>
          </div>
          <p className="text-xs font-medium text-slate-500 mt-1 tabular-nums">
            Created on{" "}
            {order.createdAt
              ? new Date(order.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "—"}
          </p>
        </div>

        <button
          onClick={handleClose}
          type="button"
          disabled={isCompleting}
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          title="Close panel"
          aria-label="Close"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-6 space-y-6 print:overflow-visible print:px-0">
        {/* Contracting Party & Assigned Asset */}
        <section
          aria-labelledby="ro-parties-heading"
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
            <span
              id="ro-parties-heading"
              className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block"
            >
              Contracting Party &amp; Assigned Asset
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200">
            <div className="bg-white px-4 py-3.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Customer
              </dt>
              <dd className="mt-1">
                <div className="font-semibold text-slate-900 text-sm sm:text-base">
                  {order.customerName}
                </div>
                {order.billingCompany && (
                  <div className="text-xs text-slate-600 font-medium mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <span>Billed by:</span>
                    <span className="font-semibold text-slate-800 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[11px]">
                      {order.billingCompany}
                    </span>
                  </div>
                )}
                {order.customerId && (
                  <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    Customer ID: #{order.customerId}
                  </div>
                )}
              </dd>
            </div>

            <div className="bg-white px-4 py-3.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Generator Asset
              </dt>
              <dd className="mt-1">
                <div className="font-semibold text-slate-900 text-sm sm:text-base">
                  {order.generatorName}
                </div>
                {order.generatorKva && (
                  <div className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 tabular-nums">
                    {order.generatorKva} kVA
                  </div>
                )}
                {order.generatorId && (
                  <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    Generator ID: #{order.generatorId}
                  </div>
                )}
              </dd>
            </div>
          </dl>
        </section>

        {/* Contract Terms, Schedule & Deployment */}
        <section
          aria-labelledby="ro-terms-heading"
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
            <h2
              id="ro-terms-heading"
              className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
            >
              Contract Terms, Schedule &amp; Deployment
            </h2>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200">
            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Start Date
              </dt>
              <dd className="font-semibold text-slate-900 text-sm tabular-nums">
                {formatDate(order.startDate)}
              </dd>
            </div>
            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                End Date
              </dt>
              <dd className="font-semibold text-slate-900 text-sm tabular-nums">
                {formatDate(order.endDate)}
              </dd>
            </div>
            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Billing Type
              </dt>
              <dd>
                <span className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                  {order.rentalType || "Monthly"}
                </span>
              </dd>
            </div>
            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-1.5">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                {getRateLabel(order.rentalType)}
              </dt>
              <dd className="font-semibold text-slate-900 text-sm tabular-nums">
                {formatINR(order.dailyRate)}/{getRateUnit(order.rentalType)}
              </dd>
            </div>
          </dl>

          <div className="divide-y divide-slate-200 border-t border-slate-200">
            {/* Site / Delivery Location */}
            {order.siteLocation && (
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Site / Delivery Location
                </span>
                <span className="font-semibold text-slate-900">
                  {order.siteLocation}
                </span>
              </div>
            )}

            {/* Delivery Challan & E-Way Bill */}
            {(order.dcNumber || order.ewayBill) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 text-xs">
                <div className="bg-white px-4 py-3">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                    DC Number
                  </span>
                  <span className="mt-1 inline-block font-mono font-semibold text-slate-900 tabular-nums">
                    {order.dcNumber || <span className="font-sans font-normal text-slate-400">—</span>}
                  </span>
                </div>
                <div className="bg-white px-4 py-3">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                    E-Way Bill
                  </span>
                  <span className="mt-1 inline-block font-mono font-semibold text-slate-900 tabular-nums">
                    {order.ewayBill || <span className="font-sans font-normal text-slate-400">—</span>}
                  </span>
                </div>
              </div>
            )}

            {/* Meter Reading / Hours */}
            {(order.startHours !== null && order.startHours !== undefined ||
              order.closeHours !== null && order.closeHours !== undefined) && (
              <div className="px-4 py-3 flex items-center justify-between flex-wrap gap-3 text-xs bg-white">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Meter Reading (Hours)
                </span>
                <div className="flex items-center gap-4 flex-wrap font-mono text-xs tabular-nums">
                  <div>
                    <span className="text-slate-500 font-sans text-[11px] mr-1">Start:</span>
                    <span className="font-semibold text-slate-900">
                      {order.startHours !== null && order.startHours !== undefined
                        ? `${order.startHours} hrs`
                        : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans text-[11px] mr-1">Close:</span>
                    <span className="font-semibold text-slate-900">
                      {order.closeHours !== null && order.closeHours !== undefined
                        ? `${order.closeHours} hrs`
                        : "—"}
                    </span>
                  </div>
                  {order.startHours !== null &&
                    order.startHours !== undefined &&
                    order.closeHours !== null &&
                    order.closeHours !== undefined && (
                      <div className="bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                        <span className="text-slate-600 font-sans text-[11px] mr-1">
                          Total Run:
                        </span>
                        <span className="font-semibold text-slate-900">
                          {Math.max(0, Number(order.closeHours) - Number(order.startHours))
                            .toFixed(2)
                            .replace(/\.?0+$/, "")}{" "}
                          hrs
                        </span>
                      </div>
                    )}
                </div>
              </div>
            )}

            {/* Inclusions */}
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs bg-white">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Contract Inclusions
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {order.dieselIncluded ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                    Diesel Included{order.dieselValue ? ` (${order.dieselValue})` : ""}
                  </span>
                ) : null}
                {order.operatorIncluded ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                    Operator Included
                  </span>
                ) : null}
                {!order.dieselIncluded && !order.operatorIncluded && (
                  <span className="text-xs text-slate-400">
                    Standard rental (no additional inclusions)
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Financial Breakdown */}
        <section
          aria-labelledby="ro-financial-heading"
          className="border border-slate-200 rounded-xl bg-white overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200">
            <h2
              id="ro-financial-heading"
              className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
            >
              Financial &amp; Tax Breakdown
            </h2>
          </div>

          <div className="px-4 sm:px-5 py-3.5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Rental Charge</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatINR(order.rentalCharge)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>GST ({order.gstRate ? `${order.gstRate}%` : "18%"})</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatINR(order.gstAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Transport Charges</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatINR(order.transportCharges)}
              </span>
            </div>
            {Number(order.securityDeposit) > 0 && (
              <div className="flex items-center justify-between text-slate-600">
                <span>Advance Payment</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatINR(order.securityDeposit)}
                </span>
              </div>
            )}
            <div className="border-t border-slate-200 pt-2.5 flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm uppercase tracking-wider">
                Grand Total
              </span>
              <span className="font-bold text-[#083a60] text-xl tabular-nums">
                {formatINR(order.totalAmount)}
              </span>
            </div>
          </div>
        </section>

        {/* Notes */}
        {order.notes && (
          <section aria-labelledby="ro-notes-heading" className="space-y-2">
            <h2
              id="ro-notes-heading"
              className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
            >
              Agreement Notes
            </h2>
            <div className="px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {order.notes}
            </div>
          </section>
        )}
      </div>

        {/* Footer Actions */}
        <div className="px-6 sm:px-7 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0 print:hidden">
          {canManage ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDeleteClick(order);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200/80 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Order</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-slate-400">
              View-only access
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              title="Print Order Details"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print</span>
            </button>
            {canManage && onEditClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditClick(order);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
                <span>Edit Order</span>
              </button>
            )}
            {canManage && isActive && (
              <button
                type="button"
                onClick={handleComplete}
                disabled={isCompleting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#083a60] hover:bg-[#0c4a7e] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isCompleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Completing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Mark Completed</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
  );
}
