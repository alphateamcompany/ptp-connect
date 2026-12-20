"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import { Dispatch } from "@/lib/db/schema";

interface DispatchCardProps {
  dispatch: Dispatch;
  onDeleteClick: (dispatch: Dispatch) => void;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  if (/^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/.test(dateStr)) return dateStr;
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

export function DispatchCard({ dispatch, onDeleteClick }: DispatchCardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition-all duration-200 p-6 flex flex-col justify-between">
      <div>
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-4 mb-4 pb-3.5 border-b border-slate-100">
          <div className="min-w-0 flex-1">
            <span className="font-mono text-xs font-semibold text-slate-500 tracking-wide block mb-1 tabular-nums">
              {dispatch.orderNumber}
            </span>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight leading-snug truncate">
              {dispatch.customerName}
            </h3>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              {dispatch.generatorName}
            </p>
          </div>

          <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
            Dispatched
          </span>
        </div>

        {/* Details 2-Column Grid */}
        <div className="grid grid-cols-2 gap-y-2.5 gap-x-6 text-xs mt-3 tabular-nums">
          <div className="space-y-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Date
              </span>
              <span className="font-semibold text-slate-900 text-sm">
                {formatDate(dispatch.dispatchDate)}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Vehicle
              </span>
              <span className="font-mono font-semibold text-slate-900 text-sm">
                {dispatch.vehicleNumber}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Fuel Filled
              </span>
              <span className="font-semibold text-slate-900 text-sm">
                {dispatch.fuelFilled ?? 0} L
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Driver
              </span>
              <span className="font-semibold text-slate-900 text-sm">
                {dispatch.driverName}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Meter Hours
              </span>
              <span className="font-mono font-semibold text-slate-900 text-sm">
                {dispatch.hoursBeforeDispatch ?? 0} hrs
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer / Divider & Delete Action */}
      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-end">
        <button
          type="button"
          onClick={() => onDeleteClick(dispatch)}
          title="Delete Dispatch"
          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
          aria-label="Delete Dispatch"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
