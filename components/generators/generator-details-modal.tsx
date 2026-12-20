"use client";

import React, { useState, useRef, useId } from "react";
import { Generator, RentalOrder } from "@/lib/db/schema";
import { SidePanel, useSidePanelClose } from "@/components/ui/side-panel";
import { GeneratorOrderHistoryPanel } from "./generator-order-history";
import {
  X,
  Edit,
  Trash2,
  ExternalLink,
  Phone,
  History,
  Info,
} from "lucide-react";

type GeneratorDetailsTab = "details" | "history";

interface GeneratorDetailsModalProps {
  generator: Generator | null;
  orders?: RentalOrder[];
  initialTab?: GeneratorDetailsTab;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (generator: Generator) => void;
  onDelete: (id: number) => Promise<void>;
  canManage?: boolean;
}

export function GeneratorDetailsModal({
  generator,
  orders = [],
  initialTab = "details",
  isOpen,
  onClose,
  onEdit,
  onDelete,
  canManage = true,
}: GeneratorDetailsModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !generator) return null;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      disableClose={isDeleting}
      ariaLabelledBy="generator-details-modal-title"
      className="sm:max-w-2xl"
    >
      <GeneratorDetailsContent
        key={`${generator.id}-${initialTab}`}
        generator={generator}
        orders={orders}
        initialTab={initialTab}
        isDeleting={isDeleting}
        setIsDeleting={setIsDeleting}
        onClose={onClose}
        onEdit={onEdit}
        onDelete={onDelete}
        canManage={canManage}
      />
    </SidePanel>
  );
}

function GeneratorDetailsContent({
  generator,
  orders,
  initialTab,
  isDeleting,
  setIsDeleting,
  onClose,
  onEdit,
  onDelete,
  canManage = true,
}: Omit<GeneratorDetailsModalProps, "isOpen" | "generator" | "orders" | "initialTab"> & {
  generator: Generator;
  orders: RentalOrder[];
  initialTab: GeneratorDetailsTab;
  isDeleting: boolean;
  setIsDeleting: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const requestClose = useSidePanelClose();
  const handleClose = requestClose ?? onClose;
  const [activeTab, setActiveTab] = useState<GeneratorDetailsTab>(initialTab);
  const instanceId = useId();
  const detailsTabId = `${instanceId}-details-tab`;
  const historyTabId = `${instanceId}-history-tab`;
  const detailsTabRef = useRef<HTMLButtonElement>(null);
  const historyTabRef = useRef<HTMLButtonElement>(null);

  const selectTabAndFocus = (tab: GeneratorDetailsTab) => {
    setActiveTab(tab);
    const targetRef = tab === "details" ? detailsTabRef : historyTabRef;
    targetRef.current?.focus();
    targetRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      selectTabAndFocus(activeTab === "details" ? "history" : "details");
    } else if (e.key === "Home") {
      e.preventDefault();
      selectTabAndFocus("details");
    } else if (e.key === "End") {
      e.preventDefault();
      selectTabAndFocus("history");
    }
  };

  const formatCurrency = (val: string | number | null) => {
    if (!val) return "Not specified";
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (isNaN(num)) return String(val);
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === "available") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          Available
        </span>
      );
    }
    if (s === "breakdown") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
          Breakdown
        </span>
      );
    }
    if (s === "maintenance" || s === "under maintenance") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          Maintenance
        </span>
      );
    }
    if (s === "on rent") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          On Rent
        </span>
      );
    }
    if (s === "sales" || s === "sold") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
          Sales
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        {status}
      </span>
    );
  };

  const currentLocationDisplay =
    generator.currentLocation ||
    (generator.status?.toLowerCase() === "sales" ? "—" : "Main Yard");

  const handleDelete = async () => {
    if (isDeleting) return;
    if (confirm(`Are you sure you want to delete ${generator.generatorId} (${generator.name})?`)) {
      setIsDeleting(true);
      try {
        await onDelete(generator.id);
        handleClose();
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-5 pb-4 border-b border-slate-200 shrink-0">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Fleet Asset Record
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <h1
              id="generator-details-modal-title"
              className="font-bold text-slate-900 text-lg tracking-tight font-mono"
            >
              {generator.generatorId}
            </h1>
            {generator.assetId && (
              <span className="text-xs font-mono font-medium text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                Assert ID: {generator.assetId}
              </span>
            )}
            {getStatusBadge(generator.status)}
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1 truncate">
            {generator.name}
            {generator.model ? ` · ${generator.model}` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          disabled={isDeleting}
          className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Close"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Section Tabs: Details | Order History */}
      <div
        role="tablist"
        aria-label="Generator sections"
        className="flex items-center gap-1 px-6 sm:px-7 border-b border-slate-200/80 bg-slate-50/50 shrink-0 overflow-x-auto"
      >
        <button
          ref={detailsTabRef}
          type="button"
          role="tab"
          id={detailsTabId}
          aria-selected={activeTab === "details"}
          tabIndex={activeTab === "details" ? 0 : -1}
          onClick={() => setActiveTab("details")}
          onKeyDown={handleTabKeyDown}
          className="relative inline-flex items-center gap-2 px-3.5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors text-slate-500 hover:text-slate-800 aria-selected:text-[#083a60] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-transparent aria-selected:after:border-[#083a60]"
        >
          <Info className="w-4 h-4" aria-hidden="true" />
          <span>Details</span>
        </button>

        <button
          ref={historyTabRef}
          type="button"
          role="tab"
          id={historyTabId}
          aria-selected={activeTab === "history"}
          tabIndex={activeTab === "history" ? 0 : -1}
          onClick={() => setActiveTab("history")}
          onKeyDown={handleTabKeyDown}
          className="relative inline-flex items-center gap-2 px-3.5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors text-slate-500 hover:text-slate-800 aria-selected:text-[#083a60] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-transparent aria-selected:after:border-[#083a60]"
        >
          <History className="w-4 h-4" aria-hidden="true" />
          <span>Order History</span>
          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold bg-slate-200/80 text-slate-700">
            {orders.length}
          </span>
        </button>
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto">
        {/* Tab Panel 1: Details */}
        <div role="tabpanel" aria-labelledby={detailsTabId} hidden={activeTab !== "details"}>
          <div className="px-6 sm:px-7 py-6 space-y-6">
        {/* Asset Specification & Custody Summary */}
        <section
          aria-labelledby="asset-spec-heading"
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <span
                id="asset-spec-heading"
                className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block"
              >
                Fleet Asset Specification &amp; Custody
              </span>
              <h2 className="font-semibold text-base text-slate-900 tracking-tight mt-0.5 truncate">
                {generator.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-[#083a60] bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shrink-0 tabular-nums"
            >
              <span>
                {orders.length} {orders.length === 1 ? "Order" : "Orders"} in History
              </span>
            </button>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200">
            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-2">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
                Capacity
              </dt>
              <dd className="text-sm sm:text-[15px] font-semibold text-slate-900 tabular-nums">
                {parseFloat(String(generator.capacityKva))} kVA
              </dd>
            </div>

            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-2">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
                Purchased Running Hours
              </dt>
              <dd className="text-sm sm:text-[15px] font-semibold text-slate-900 tabular-nums">
                {generator.currentHours ?? 0} hrs
              </dd>
            </div>

            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-2">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
                Fuel Tank
              </dt>
              <dd
                className={`text-sm sm:text-[15px] tabular-nums ${
                  generator.fuelTankLiters
                    ? "font-semibold text-slate-900"
                    : "font-medium text-slate-500"
                }`}
              >
                {generator.fuelTankLiters ? `${generator.fuelTankLiters} L` : "N/A"}
              </dd>
            </div>

            <div className="bg-white px-4 py-3.5 flex flex-col justify-between gap-2 min-w-0">
              <dt className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-snug">
                Current Location
              </dt>
              <dd
                className="text-sm sm:text-[15px] font-semibold text-slate-900 truncate"
                title={currentLocationDisplay}
              >
                {currentLocationDisplay}
              </dd>
            </div>
          </dl>
        </section>

        {/* Technical Details Grid */}
        <section aria-labelledby="machinery-id-heading">
          <h2
            id="machinery-id-heading"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-2.5"
          >
            Machinery &amp; Identification
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden text-sm">
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Year of Manufacture</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {generator.manufacturingYear || <span className="text-slate-400 font-normal">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Serial Number</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 font-mono text-xs">
                {generator.serialNumber || <span className="text-slate-400 font-normal font-sans">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Engine Make</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {generator.engineMake || <span className="text-slate-400 font-normal">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Engine Number</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 font-mono text-xs">
                {generator.engineNumber || <span className="text-slate-400 font-normal font-sans">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Alternator Make</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {generator.alternatorMake || <span className="text-slate-400 font-normal">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Alternator Number</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 font-mono text-xs">
                {generator.alternatorNumber || <span className="text-slate-400 font-normal font-sans">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Controller Type</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {generator.controllerType || <span className="text-slate-400 font-normal">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Model</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {generator.model || <span className="text-slate-400 font-normal">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Assert ID</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 font-mono text-xs">
                {generator.assetId || <span className="text-slate-400 font-normal font-sans">—</span>}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Drive Link</dt>
              <dd className="mt-0.5">
                {generator.driveLink ? (
                  <a
                    href={generator.driveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#083a60] hover:text-[#0c4a7e] hover:underline truncate max-w-full"
                    title={generator.driveLink}
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Open Drive Link</span>
                  </a>
                ) : (
                  <span className="text-slate-400 text-xs">—</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        {/* Commercial & Financial Details */}
        <section aria-labelledby="commercial-details-heading">
          <h2
            id="commercial-details-heading"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-2.5"
          >
            Purchase &amp; Commercial Details
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden text-sm">
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Purchase Date</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {generator.purchaseDate || (
                  <span className="text-slate-400 font-normal">Not recorded</span>
                )}
              </dd>
            </div>
            <div className="bg-white px-4 py-3">
              <dt className="text-xs text-slate-500">Purchase Cost</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {generator.purchaseCost ? (
                  formatCurrency(generator.purchaseCost)
                ) : (
                  <span className="text-slate-400 font-normal">Not recorded</span>
                )}
              </dd>
            </div>
            <div className="bg-white px-4 py-3 sm:col-span-2">
              <dt className="text-xs text-slate-500">Purchased Location</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {generator.location || (
                  <span className="text-slate-400 font-normal">Not recorded</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        {/* Buying & Selling Person Details */}
        <section aria-labelledby="contacts-heading">
          <h2
            id="contacts-heading"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-2.5"
          >
            Buying &amp; Selling Contacts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden text-sm">
            <div className="bg-white px-4 py-3.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Buying Person
              </span>
              <div className="font-semibold text-slate-900 text-sm">
                {generator.buyingPersonName || (
                  <span className="text-slate-400 font-normal">—</span>
                )}
              </div>
              {generator.buyingPersonPhone ? (
                <a
                  href={`tel:${generator.buyingPersonPhone}`}
                  className="inline-flex items-center gap-1.5 text-xs text-[#083a60] hover:text-[#0c4a7e] hover:underline font-medium mt-1 tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  {generator.buyingPersonPhone}
                </a>
              ) : (
                <div className="text-xs text-slate-400 mt-1">No phone recorded</div>
              )}
            </div>

            <div className="bg-white px-4 py-3.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Selling Person
              </span>
              <div className="font-semibold text-slate-900 text-sm">
                {generator.sellingPersonName || (
                  <span className="text-slate-400 font-normal">—</span>
                )}
              </div>
              {generator.sellingPersonPhone ? (
                <a
                  href={`tel:${generator.sellingPersonPhone}`}
                  className="inline-flex items-center gap-1.5 text-xs text-[#083a60] hover:text-[#0c4a7e] hover:underline font-medium mt-1 tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  {generator.sellingPersonPhone}
                </a>
              ) : (
                <div className="text-xs text-slate-400 mt-1">No phone recorded</div>
              )}
            </div>
          </div>
        </section>

        {/* Notes */}
        {generator.notes && (
          <section aria-labelledby="notes-heading">
            <h2
              id="notes-heading"
              className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-2.5"
            >
              Operational Notes
            </h2>
            <div className="px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {generator.notes}
            </div>
          </section>
        )}
          </div>
        </div>

        {/* Tab Panel 2: Order History */}
        <div role="tabpanel" aria-labelledby={historyTabId} hidden={activeTab !== "history"}>
          <div className="px-6 sm:px-7 py-6">
            <GeneratorOrderHistoryPanel orders={orders} />
          </div>
        </div>
      </div>

        {/* Panel Footer with Actions: Close, Delete, and EDIT */}
        <div className="flex items-center justify-between px-6 sm:px-7 py-4 bg-slate-50/70 border-t border-slate-100 shrink-0">
          {canManage ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span className="sm:hidden">Delete</span>
              <span className="hidden sm:inline">Delete Generator</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-slate-400">
              View-only access
            </span>
          )}

          <div className="flex items-center gap-2.5">
            {generator.driveLink && (
              <a
                href={generator.driveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-xl border border-blue-200 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Drive Link</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleClose}
              disabled={isDeleting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-white transition-colors cursor-pointer disabled:opacity-50"
            >
              Close
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  onEdit(generator);
                }}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Edit className="w-4 h-4" aria-hidden="true" />
                <span className="sm:hidden">Edit</span>
                <span className="hidden sm:inline">Edit Generator</span>
              </button>
            )}
          </div>
        </div>
      </div>
  );
}
