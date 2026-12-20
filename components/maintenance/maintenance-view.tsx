"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  CheckCircle2,
  Eye,
} from "lucide-react";
import { MaintenanceRecord, Generator } from "@/lib/db/schema";
import {
  createMaintenanceRecord,
  deleteMaintenanceRecord,
  CreateMaintenanceRecordInput,
  MaintenanceStats,
} from "@/app/maintenance/actions";
import { LogMaintenanceModal } from "./log-maintenance-modal";
import { DeleteMaintenanceModal } from "./delete-maintenance-modal";
import { MaintenanceDetailsModal } from "./maintenance-details-modal";

interface MaintenanceViewProps {
  initialRecords: MaintenanceRecord[];
  generators: Generator[];
  stats?: MaintenanceStats;
}

function formatRupee(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

function formatServiceDate(dateStr: string): string {
  if (!dateStr) return "-";
  // If DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split("/").map(Number);
    const date = new Date(year, month - 1, day);
    if (!isNaN(date.getTime())) {
      const monthName = date.toLocaleDateString("en-GB", { month: "short" });
      return `${day} ${monthName} ${year}`;
    }
  }
  // If YYYY-MM-DD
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

export function MaintenanceView({
  initialRecords,
  generators,
}: MaintenanceViewProps) {
  const [records, setRecords] = useState<MaintenanceRecord[]>(initialRecords);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<MaintenanceRecord | null>(null);
  const [recordToView, setRecordToView] = useState<MaintenanceRecord | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleCreateRecord = async (data: CreateMaintenanceRecordInput) => {
    const res = await createMaintenanceRecord(data);
    if (res.success && res.data) {
      setRecords((prev) => [res.data as MaintenanceRecord, ...prev]);
      showNotification(`Service recorded for ${data.generatorName}`);
      return { success: true };
    }
    return {
      success: false,
      error: res.error || "Failed to create maintenance record",
    };
  };

  const handleDeleteRecord = async (id: number) => {
    const res = await deleteMaintenanceRecord(id);
    if (res.success) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
      showNotification("Maintenance record deleted");
    } else {
      alert("Error deleting record: " + (res.error || "Unknown error"));
    }
  };

  const totalCost = records.reduce(
    (sum, rec) => sum + (parseFloat(String(rec.cost)) || 0),
    0
  );
  const availableMarkedCount = records.filter((rec) => rec.markAvailable).length;
  const avgCost = records.length > 0 ? Math.round(totalCost / records.length) : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 bg-[#083a60] text-white px-4 py-2.5 rounded-lg shadow-lg border border-white/10 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium">{notification}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Fleet Servicing &amp; Preventive Care
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Maintenance
          </h1>
          <p className="text-sm font-normal text-slate-500 mt-1">
            Log service interventions, track maintenance costs, and monitor meter schedules
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsLogModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          <span>Log Service</span>
        </button>
      </div>

      {/* 4 KPI Summary Strip */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Service Records
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {records.length}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Logged maintenance events
            </span>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Total Service Spend
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {formatRupee(totalCost)}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Cumulative service cost
            </span>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Avg. Cost Per Service
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {formatRupee(avgCost)}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Mean intervention expenditure
            </span>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Returned to Available
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {availableMarkedCount}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Cleared back for fleet hire
            </span>
          </div>
        </div>
      </div>

      {/* Service History Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Service History
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {records.length} {records.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Service history records"
          className="overflow-x-auto focus:outline-none"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 whitespace-nowrap">Date</th>
                <th className="px-5 py-3 whitespace-nowrap">Generator</th>
                <th className="px-5 py-3 whitespace-nowrap">Service Type</th>
                <th className="px-5 py-3 whitespace-nowrap">Technician</th>
                <th className="px-5 py-3 whitespace-nowrap text-right">Total Cost</th>
                <th className="px-5 py-3 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    No maintenance records found. Click &quot;+ Log Service&quot; to add one.
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatServiceDate(rec.serviceDate)}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-slate-900 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setRecordToView(rec)}
                        className="text-left hover:text-[#083a60] hover:underline cursor-pointer transition-colors"
                        title="Click to view details"
                      >
                        {rec.generatorName}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1.5 max-w-xs">
                        {rec.serviceType ? (
                          rec.serviceType
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .map((type, idx) => (
                              <span
                                key={idx}
                                className="inline-block px-2 py-0.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 bg-slate-100 whitespace-nowrap"
                              >
                                {type}
                              </span>
                            ))
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                      {rec.technician || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-slate-900 whitespace-nowrap text-right tabular-nums">
                      {formatRupee(rec.cost)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setRecordToView(rec)}
                          className="p-1.5 text-slate-400 hover:text-[#083a60] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          title="View service details"
                          aria-label="View service details"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                        {rec.pdfLink && (
                          <a
                            href={
                              rec.pdfLink.startsWith("http://") ||
                              rec.pdfLink.startsWith("https://")
                                ? rec.pdfLink
                                : `https://${rec.pdfLink}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-200 transition-colors"
                            title="Open PDF Document"
                          >
                            PDF
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setRecordToDelete(rec)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="Delete service log"
                          aria-label="Delete service log"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {records.length > 0 && (
          <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>
              Showing <span className="font-semibold text-slate-900">{records.length}</span>{" "}
              {records.length === 1 ? "service log" : "service logs"}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              PTP Connect · Maintenance Ledger
            </span>
          </div>
        )}
      </div>

      {/* Log Maintenance Modal */}
      <LogMaintenanceModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        generators={generators}
        onSubmit={handleCreateRecord}
      />

      {/* Maintenance Details Modal */}
      {recordToView && (
        <MaintenanceDetailsModal
          record={recordToView}
          isOpen={!!recordToView}
          onClose={() => setRecordToView(null)}
          onDeleteClick={(rec) => {
            setRecordToView(null);
            setRecordToDelete(rec);
          }}
          generator={
            recordToView.generatorId
              ? generators.find((g) => g.id === recordToView.generatorId)
              : null
          }
        />
      )}

      {/* Delete Maintenance Modal */}
      {recordToDelete && (
        <DeleteMaintenanceModal
          record={recordToDelete}
          isOpen={!!recordToDelete}
          onClose={() => setRecordToDelete(null)}
          onConfirm={handleDeleteRecord}
        />
      )}
    </div>
  );
}
