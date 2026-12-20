"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { SiteLog, RentalOrder } from "@/lib/db/schema";
import type { UserRole } from "@/lib/auth-shared";
import { NewSiteLogModal } from "./new-site-log-modal";
import { DeleteSiteLogModal } from "./delete-site-log-modal";
import {
  createSiteLog,
  deleteSiteLog,
  CreateSiteLogInput,
} from "@/app/monitoring/actions";

interface MonitoringViewProps {
  initialLogs: SiteLog[];
  rentalOrders: RentalOrder[];
  userRole?: UserRole;
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  if (/[a-zA-Z]/.test(dateStr)) return dateStr;

  // DD/MM/YYYY
  const parts = dateStr.split("/");
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  }

  // YYYY-MM-DD
  const isoParts = dateStr.split("-");
  if (isoParts.length === 3) {
    const year = parseInt(isoParts[0], 10);
    const month = parseInt(isoParts[1], 10) - 1;
    const day = parseInt(isoParts[2], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  }

  return dateStr;
}

export function MonitoringView({
  initialLogs,
  rentalOrders,
  userRole = "admin",
}: MonitoringViewProps) {
  const isAdmin = userRole === "admin" || userRole === "manager";
  const [logs, setLogs] = useState<SiteLog[]>(initialLogs);
  const [prevInitial, setPrevInitial] = useState(initialLogs);
  if (prevInitial !== initialLogs) {
    setPrevInitial(initialLogs);
    setLogs(initialLogs);
  }

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [logToDelete, setLogToDelete] = useState<SiteLog | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Metrics calculations
  const totalRuntime = logs.reduce((sum, log) => sum + (Number(log.runningHours) || 0), 0);
  const totalDieselFilled = logs.reduce((sum, log) => sum + (Number(log.dieselFilled) || 0), 0);
  const breakdownsCount = logs.filter(
    (log) => log.breakdownReport && log.breakdownReport.trim().length > 0
  ).length;
  const totalLogsCount = logs.length;

  const handleCreateLog = async (data: CreateSiteLogInput) => {
    const res = await createSiteLog(data);
    if (res.success && res.data) {
      const created = res.data as SiteLog;
      setLogs((prev) => [created, ...prev]);
      showNotification(`Site log for ${created.orderNumber} saved successfully`);
      return { success: true };
    }
    return {
      success: false,
      error: res.error || "Failed to save site log",
    };
  };

  const handleDeleteConfirm = async (id: number) => {
    const res = await deleteSiteLog(id);
    if (res.success) {
      setLogs((prev) => prev.filter((item) => item.id !== id));
      showNotification("Site log deleted successfully");
    } else {
      alert(res.error || "Failed to delete site log");
    }
  };

  return (
    <div className="w-full p-8 space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-16 lg:top-6 left-4 right-4 lg:left-auto lg:right-6 z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-sm animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Field Operations Telemetry
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Site Monitoring
          </h1>
          <p className="text-sm font-normal text-slate-500 mt-1">
            Daily runtime, fuel replenishment, and breakdown logs from field operators
          </p>
        </div>

        {/* "+ Add Log" button */}
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-2xs transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          <span>Add Log</span>
        </button>
      </div>

      {/* 4 KPI Summary Strip */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {/* Total Runtime */}
          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Total Runtime
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {totalRuntime} hrs
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Cumulative hours across sites
            </span>
          </div>

          {/* Diesel Filled */}
          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Diesel Filled
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {totalDieselFilled} L
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Cumulative fuel replenished
            </span>
          </div>

          {/* Breakdowns */}
          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Breakdowns
            </span>
            <span
              className={`text-2xl lg:text-3xl font-bold mt-1.5 tabular-nums ${
                breakdownsCount > 0 ? "text-rose-700" : "text-slate-900"
              }`}
            >
              {breakdownsCount}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Reported incident logs
            </span>
          </div>

          {/* Total Logs */}
          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Total Logs
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {totalLogsCount}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Recorded field entries
            </span>
          </div>
        </div>
      </div>

      {/* Recent Site Logs Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Recent Site Logs
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {logs.length} {logs.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="p-12 text-center">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
              Field Operations Ledger
            </span>
            <h3 className="text-base font-semibold text-slate-900">
              No site logs yet
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Record daily runtime, fuel usage, and operator logs from field operations.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Log
            </button>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Recent site monitoring logs"
            className="overflow-x-auto focus:outline-none"
          >
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Rental / Site</th>
                  <th className="px-6 py-3">Hours</th>
                  <th className="px-6 py-3">Fuel +/-</th>
                  <th className="px-6 py-3">Remarks</th>
                  {isAdmin && <th className="px-6 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-6 py-3.5 text-xs font-medium text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDisplayDate(log.logDate)}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md tabular-nums">
                          {log.orderNumber}
                        </span>
                        <span className="font-semibold text-sm text-slate-900">
                          {log.customerName}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {log.generatorName}
                        {log.location ? ` · ${log.location}` : ""}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-sm text-slate-900 whitespace-nowrap tabular-nums">
                      {log.runningHours} hrs
                    </td>
                    <td className="px-6 py-3.5 text-xs whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-slate-900">
                        +{log.dieselFilled} L
                      </span>{" "}
                      <span className="text-slate-500 font-medium">
                        / {log.dieselBalance} L bal
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600 max-w-xs">
                      {log.operatorRemarks ? (
                        <span>{log.operatorRemarks}</span>
                      ) : (
                        <span className="text-slate-400">&mdash;</span>
                      )}
                      {log.breakdownReport && (
                        <div className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                          Breakdown: {log.breakdownReport}
                        </div>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setLogToDelete(log)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="Delete Log"
                          aria-label={`Delete log for ${log.orderNumber}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {logs.length > 0 && (
          <div className="px-6 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>
              Showing <span className="font-semibold text-slate-900">{logs.length}</span>{" "}
              {logs.length === 1 ? "site log" : "site logs"}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              PTP Connect · Field Operations Ledger
            </span>
          </div>
        )}
      </div>

      {/* New Site Log Modal */}
      {isAddModalOpen && (
        <NewSiteLogModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          rentalOrders={rentalOrders}
          onSubmit={handleCreateLog}
        />
      )}

      {/* Delete Confirmation Modal */}
      {logToDelete && (
        <DeleteSiteLogModal
          log={logToDelete}
          isOpen={Boolean(logToDelete)}
          onClose={() => setLogToDelete(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  );
}
