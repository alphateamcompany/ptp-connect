"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { DashboardRevenueRecord } from "@/lib/dashboard";

interface RevenueChartProps {
  records: DashboardRevenueRecord[];
  referenceDateIso: string;
  revenueSource: "invoices" | "rental_orders";
}

type ViewMode = "monthly" | "yearly";

interface BarPoint {
  key: string;
  label: string;
  value: number;
}

const MONTH_NAMES = [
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

function formatIndianNumber(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

function computeNiceMax(maxValue: number): { max: number; ticks: number[] } {
  if (maxValue <= 0) {
    return {
      max: 100000,
      ticks: [0, 25000, 50000, 75000, 100000],
    };
  }
  const roughStep = maxValue / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / magnitude;
  let niceResidual = 1;
  if (residual <= 1) niceResidual = 1;
  else if (residual <= 2) niceResidual = 2;
  else if (residual <= 2.5) niceResidual = 2.5;
  else if (residual <= 5) niceResidual = 5;
  else niceResidual = 10;

  const step = niceResidual * magnitude;
  const max = Math.ceil(maxValue / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) {
    ticks.push(Math.round(v));
  }
  // Ensure 4-5 evenly spaced ticks
  return { max: ticks[ticks.length - 1] || max, ticks };
}

export function RevenueChart({
  records,
  referenceDateIso,
  revenueSource,
}: RevenueChartProps) {
  const [view, setView] = useState<ViewMode>("monthly");
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const { bars, isFallbackWindow } = useMemo<{
    bars: BarPoint[];
    isFallbackWindow: boolean;
  }>(() => {
    const ref = new Date(referenceDateIso);
    const refYear = isNaN(ref.getFullYear()) ? 2026 : ref.getFullYear();
    const refMonth = isNaN(ref.getMonth()) ? 0 : ref.getMonth();

    if (view === "monthly") {
      const monthTotals = new Map<string, number>();
      let latestKey: string | null = null;

      for (const r of records) {
        if (!r.date || r.date.length < 7) continue;
        const ym = r.date.slice(0, 7);
        monthTotals.set(ym, (monthTotals.get(ym) || 0) + r.amount);
        if (!latestKey || ym > latestKey) {
          latestKey = ym;
        }
      }

      const buildSixMonthsEndingAt = (endYear: number, endMonth: number): BarPoint[] => {
        const result: BarPoint[] = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(endYear, endMonth - i, 1);
          const y = d.getFullYear();
          const m = d.getMonth();
          const key = `${y}-${String(m + 1).padStart(2, "0")}`;
          result.push({
            key,
            label: `${MONTH_NAMES[m]} ${y}`,
            value: monthTotals.get(key) || 0,
          });
        }
        return result;
      };

      const currentWindow = buildSixMonthsEndingAt(refYear, refMonth);
      const currentSum = currentWindow.reduce((sum, p) => sum + p.value, 0);

      // If no revenue falls in the current 6-month window but historical records exist,
      // shift the 6-month window to end on the most recent month with data.
      if (currentSum === 0 && latestKey) {
        const [ly, lm] = latestKey.split("-").map((n) => parseInt(n, 10));
        if (!isNaN(ly) && !isNaN(lm)) {
          return {
            bars: buildSixMonthsEndingAt(ly, lm - 1),
            isFallbackWindow: true,
          };
        }
      }

      return { bars: currentWindow, isFallbackWindow: false };
    }

    // Yearly view
    const yearTotals = new Map<number, number>();
    let minYear = refYear;
    let maxYear = refYear;
    for (const r of records) {
      if (!r.date || r.date.length < 4) continue;
      const y = parseInt(r.date.slice(0, 4), 10);
      if (isNaN(y)) continue;
      yearTotals.set(y, (yearTotals.get(y) || 0) + r.amount);
      if (y < minYear) minYear = y;
      if (y > maxYear) maxYear = y;
    }

    const startYear = Math.min(minYear, refYear - 4);
    const endYear = Math.max(maxYear, refYear);
    const cappedStart = endYear - startYear > 5 ? endYear - 5 : startYear;
    const result: BarPoint[] = [];
    for (let y = cappedStart; y <= endYear; y++) {
      result.push({
        key: String(y),
        label: String(y),
        value: yearTotals.get(y) || 0,
      });
    }
    return { bars: result, isFallbackWindow: false };
  }, [records, referenceDateIso, view]);

  const maxBarValue = useMemo(
    () => bars.reduce((max, b) => (b.value > max ? b.value : max), 0),
    [bars]
  );

  const { max: yMax, ticks: yTicks } = useMemo(
    () => computeNiceMax(maxBarValue),
    [maxBarValue]
  );

  const totalShown = useMemo(
    () => bars.reduce((sum, b) => sum + b.value, 0),
    [bars]
  );

  const yTicksDesc = useMemo(() => [...yTicks].reverse(), [yTicks]);
  const sourceLabel = revenueSource === "invoices" ? "From invoices" : "From rental orders";

  return (
    <section
      aria-labelledby="revenue-overview-title"
      className="bg-white border border-slate-200/80 rounded-2xl shadow-xs p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2
            id="revenue-overview-title"
            className="text-lg font-bold text-slate-900 tracking-tight"
          >
            Revenue Overview
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {sourceLabel}
            {isFallbackWindow ? " · Latest active period" : ""}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold tabular-nums">
            Total: {formatINR(totalShown)}
          </span>
          <label className="flex items-center gap-2 text-sm text-slate-600 font-medium">
            <span>View:</span>
            <div className="relative">
              <select
                aria-label="Revenue overview timeframe"
                value={view}
                onChange={(e) => setView(e.target.value as ViewMode)}
                className="appearance-none bg-white border border-slate-200 hover:border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-sm font-medium text-slate-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#083a60] transition-colors"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
              <ChevronDown
                className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </label>
        </div>
      </div>

      {maxBarValue === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center rounded-xl bg-slate-50/70 border border-dashed border-slate-200 text-center px-4">
          <p className="text-sm font-semibold text-slate-700">
            No revenue data for this selection
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Add rental orders or invoices to populate the {view} revenue trend.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[520px] flex gap-3">
            {/* Y-Axis Title */}
            <div className="hidden sm:flex items-center justify-center w-5 shrink-0">
              <span className="text-xs font-medium text-slate-500 -rotate-90 whitespace-nowrap">
                Revenue (₹)
              </span>
            </div>

            {/* Y-Axis Tick Labels */}
            <div className="flex flex-col justify-between items-end pr-1 h-60 shrink-0 text-xs text-slate-500 tabular-nums select-none">
              {yTicksDesc.map((tick) => (
                <span key={tick} className="leading-none -translate-y-1/2 first:translate-y-0 last:translate-y-1/2">
                  {formatIndianNumber(tick)}
                </span>
              ))}
            </div>

            {/* Plot Area */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="relative h-60 border-l border-b border-slate-200">
                {/* Horizontal gridlines */}
                {yTicksDesc.map((tick, idx) => {
                  const pct = yMax > 0 ? (tick / yMax) * 100 : 0;
                  if (idx === yTicksDesc.length - 1) return null;
                  return (
                    <div
                      key={tick}
                      style={{ bottom: `${pct}%` }}
                      className="absolute left-0 right-0 border-t border-slate-100 pointer-events-none"
                    />
                  );
                })}

                {/* Bars */}
                <div className="absolute inset-0 flex items-end justify-around gap-3 sm:gap-5 px-3 sm:px-6 pt-7">
                  {bars.map((bar) => {
                    const heightPct = yMax > 0 ? (bar.value / yMax) * 100 : 0;
                    const isHovered = hoveredKey === bar.key;
                    const displayHeight = bar.value > 0 ? Math.max(heightPct, 2) : 0;

                    return (
                      <div
                        key={bar.key}
                        onMouseEnter={() => setHoveredKey(bar.key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        className="relative flex-1 max-w-[132px] h-full flex flex-col items-center justify-end group"
                      >
                        {bar.value > 0 && (
                          <span
                            className={`text-[11px] sm:text-xs font-bold tabular-nums mb-1.5 whitespace-nowrap transition-colors ${
                              isHovered ? "text-[#067a52]" : "text-slate-800"
                            }`}
                          >
                            {formatINR(bar.value)}
                          </span>
                        )}
                        <div
                          style={{ height: `${displayHeight}%` }}
                          className={`w-full rounded-t-lg transition-all duration-200 ${
                            isHovered
                              ? "bg-[#078559] shadow-sm"
                              : "bg-[#0a9c69]"
                          }`}
                          role="img"
                          aria-label={`${bar.label}: ${formatINR(bar.value)}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* X-Axis Labels */}
              <div className="flex items-center justify-around gap-3 sm:gap-5 px-3 sm:px-6 mt-2.5">
                {bars.map((bar) => (
                  <div
                    key={bar.key}
                    className="flex-1 max-w-[132px] text-center text-xs font-medium text-slate-600 truncate"
                  >
                    {bar.label}
                  </div>
                ))}
              </div>

              <div className="text-center text-xs font-medium text-slate-500 mt-3">
                {view === "monthly" ? "Month" : "Year"}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
