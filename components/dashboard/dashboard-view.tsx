"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Calendar,
  ChevronDown,
  Zap,
  FileText,
  Wrench,
  Boxes,
  IndianRupee,
  Wallet,
} from "lucide-react";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth-shared";
import type {
  DashboardDispatchRow,
  DashboardPayload,
  DashboardServiceAlertRow,
} from "@/lib/dashboard";
import { RevenueChart } from "./revenue-chart";

interface DashboardViewProps {
  data: DashboardPayload;
  user: SessionUser;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatHeaderDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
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
  return `${weekdays[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")} ${
    months[d.getMonth()]
  } ${d.getFullYear()}`;
}

function formatMonthYear(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "current month";
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

function getDispatchBadgeClass(status: DashboardDispatchRow["status"]): string {
  switch (status) {
    case "Dispatch Today":
      return "bg-sky-50 text-sky-700 border border-sky-200/70";
    case "Scheduled":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200/70";
    case "Pending":
      return "bg-amber-50 text-amber-700 border border-amber-200/70";
    default:
      return "bg-slate-100 text-slate-600 border border-slate-200/80";
  }
}

function getServiceBadgeClass(status: DashboardServiceAlertRow["status"]): string {
  switch (status) {
    case "Overdue":
      return "bg-rose-50 text-rose-700 border border-rose-200/70";
    case "Under Maintenance":
      return "bg-violet-50 text-violet-700 border border-violet-200/70";
    case "Due Soon":
      return "bg-amber-50 text-amber-700 border border-amber-200/70";
    case "Needs Review":
      return "bg-slate-100 text-slate-700 border border-slate-200";
    default:
      return "bg-emerald-50 text-emerald-700 border border-emerald-200/70";
  }
}

export function DashboardView({ data, user }: DashboardViewProps) {
  const [selectedLocation, setSelectedLocation] = useState<string>("ALL");
  const isAdmin = user.role === "admin";

  const metrics = useMemo(() => {
    const matchesLocation = (loc: string) =>
      selectedLocation === "ALL" ||
      loc.trim().toLowerCase() === selectedLocation.trim().toLowerCase();

    const ref = new Date(data.generatedAtIso);
    const currentMonthKey = !isNaN(ref.getTime())
      ? `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`
      : "";

    const fleetGenerators = data.generators.filter(
      (g) => !g.isSold && matchesLocation(g.location)
    );
    const totalGenerators = fleetGenerators.length;
    const availableGenerators = fleetGenerators.filter(
      (g) => g.status.toLowerCase() === "available"
    ).length;

    const activeRentalsFromOrders = data.orders.filter(
      (o) =>
        o.status.toLowerCase() === "active" &&
        (selectedLocation === "ALL" || matchesLocation(o.location))
    ).length;
    const activeRentalsFromGens = fleetGenerators.filter(
      (g) => g.status.toLowerCase() === "on rent"
    ).length;
    const activeRentals = Math.max(activeRentalsFromOrders, activeRentalsFromGens);

    const filteredServiceAlerts = data.serviceAlerts.filter(
      (s) => selectedLocation === "ALL" || matchesLocation(s.location)
    );
    const serviceDueCount = filteredServiceAlerts.filter(
      (s) =>
        s.status === "Overdue" ||
        s.status === "Due Soon" ||
        s.status === "Under Maintenance"
    ).length;

    const filteredRevenue = data.revenueRecords.filter(
      (r) => selectedLocation === "ALL" || matchesLocation(r.location)
    );
    const monthlyRevenue = filteredRevenue
      .filter((r) => currentMonthKey && r.date.startsWith(currentMonthKey))
      .reduce((sum, r) => sum + r.amount, 0);

    const filteredOutstanding = data.outstandingRecords.filter(
      (o) => selectedLocation === "ALL" || matchesLocation(o.location)
    );
    const outstandingTotal = filteredOutstanding.reduce(
      (sum, o) => sum + o.amount,
      0
    );
    const outstandingCustomerCount = new Set(
      filteredOutstanding.map((o) => o.customerKey)
    ).size;

    const filteredDispatches = data.dispatches.filter(
      (d) => selectedLocation === "ALL" || matchesLocation(d.siteLocation)
    );
    const upcomingDispatches = filteredDispatches
      .filter((d) => d.isUpcoming7Days)
      .sort((a, b) => (a.dispatchTimestamp || 0) - (b.dispatchTimestamp || 0));
    const showingUpcoming = upcomingDispatches.length > 0;
    const dispatchTableRows = (
      showingUpcoming ? upcomingDispatches : filteredDispatches
    ).slice(0, 5);

    return {
      totalGenerators,
      availableGenerators,
      activeRentals,
      serviceDueCount,
      filteredRevenue,
      monthlyRevenue,
      outstandingTotal,
      outstandingCustomerCount,
      showingUpcoming,
      dispatchTableRows,
      serviceAlertRows: filteredServiceAlerts.slice(0, 6),
    };
  }, [data, selectedLocation]);

  const kpiCards = [
    {
      label: "Available Generators",
      value: String(metrics.availableGenerators),
      subtext: `of ${metrics.totalGenerators} total units`,
      icon: Zap,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Active Rentals",
      value: String(metrics.activeRentals),
      subtext: "on rent currently",
      icon: FileText,
      iconBg: "bg-blue-50 text-blue-600",
    },
    {
      label: "Service Due",
      value: String(metrics.serviceDueCount),
      subtext: "units due or overdue by hours",
      icon: Wrench,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      label: "Total Generators",
      value: String(metrics.totalGenerators),
      subtext: "active units in fleet",
      icon: Boxes,
      iconBg: "bg-purple-50 text-purple-600",
    },
    {
      label: "Monthly Revenue",
      value: formatINR(metrics.monthlyRevenue),
      subtext: `current month (${formatMonthYear(data.generatedAtIso)})`,
      icon: IndianRupee,
      iconBg: "bg-teal-50 text-teal-600",
    },
    {
      label: "Outstanding Payments",
      value: formatINR(metrics.outstandingTotal),
      subtext: `across ${metrics.outstandingCustomerCount} ${
        metrics.outstandingCustomerCount === 1 ? "customer" : "customers"
      }`,
      icon: Wallet,
      iconBg: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-5">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Overview of generator rental operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Location filter */}
          <div className="relative flex items-center">
            <MapPin
              className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <select
              aria-label="Filter dashboard by location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="appearance-none bg-white border border-slate-200 hover:border-slate-300 rounded-xl pl-9 pr-8 py-2 text-sm font-medium text-slate-700 shadow-2xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#083a60] transition-colors"
            >
              <option value="ALL">All Locations</option>
              {data.locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5"
              aria-hidden="true"
            />
          </div>

          {/* Current Date */}
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs">
            <Calendar className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span className="tabular-nums">
              {formatHeaderDate(data.generatedAtIso)}
            </span>
          </div>

          {/* User pill */}
          <div className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-xl pl-2 pr-3.5 py-1.5 shadow-2xs">
            <div className="w-7 h-7 rounded-full bg-[#083a60] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(user.name)}
            </div>
            <span className="text-sm font-medium text-slate-800 whitespace-nowrap">
              {user.name}
            </span>
          </div>
        </div>
      </header>

      {/* KPI Grid (3x2) */}
      <section
        aria-label="Key performance metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4"
      >
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-center gap-4"
            >
              <div
                className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                  card.iconBg
                )}
              >
                <Icon className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-semibold text-slate-600 truncate">
                  {card.label}
                </p>
                <p className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight tabular-nums leading-tight mt-0.5 truncate">
                  {card.value}
                </p>
                <p className="text-xs text-slate-500 mt-1 truncate">
                  {card.subtext}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Revenue Overview Bar Chart */}
      <RevenueChart
        records={metrics.filteredRevenue}
        referenceDateIso={data.generatedAtIso}
        revenueSource={data.revenueSource}
      />

      {/* Bottom 2-Column Operational Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Upcoming Dispatches */}
        <section
          aria-labelledby="upcoming-dispatches-title"
          className="xl:col-span-7 bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2
                id="upcoming-dispatches-title"
                className="text-base sm:text-lg font-bold text-slate-900 tracking-tight"
              >
                {metrics.showingUpcoming
                  ? "Upcoming Dispatches"
                  : "Recent Dispatches"}
              </h2>
              <span className="text-xs font-medium text-slate-500">
                {metrics.showingUpcoming ? "(Next 7 Days)" : "(Latest records)"}
              </span>
            </div>
            {isAdmin && (
              <Link
                href="/transport"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap"
              >
                View All
              </Link>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            {metrics.dispatchTableRows.length === 0 ? (
              <div className="py-12 px-5 text-center">
                <p className="text-sm font-medium text-slate-600">
                  No dispatches found
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedLocation === "ALL"
                    ? "Scheduled dispatches will appear here once created."
                    : `No dispatches match ${selectedLocation}.`}
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">#</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Site Location</th>
                    <th className="py-2.5 px-3">Generator</th>
                    <th className="py-2.5 px-3">Duration</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-[13px]">
                  {metrics.dispatchTableRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap tabular-nums">
                        {row.orderNumber}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDate(row.dispatchDate)}
                      </td>
                      <td className="py-3 px-3 text-slate-800 font-medium max-w-[160px] truncate">
                        {row.customerName}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-[140px] truncate">
                        {row.siteLocation}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {row.generatorLabel}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {row.duration}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                            getDispatchBadgeClass(row.status)
                          )}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Service Alerts */}
        <section
          aria-labelledby="service-alerts-title"
          className="xl:col-span-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2
                id="service-alerts-title"
                className="text-base sm:text-lg font-bold text-slate-900 tracking-tight"
              >
                Service Alerts
              </h2>
              <span className="text-xs font-medium text-slate-500">
                (By running hours)
              </span>
            </div>
            {isAdmin && (
              <Link
                href="/maintenance"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap"
              >
                View All
              </Link>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            {metrics.serviceAlertRows.length === 0 ? (
              <div className="py-12 px-5 text-center">
                <p className="text-sm font-medium text-slate-600">
                  All caught up — no service alerts
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedLocation === "ALL"
                    ? "Units appear here when under maintenance or scheduled via a maintenance record."
                    : `No service alerts match ${selectedLocation}.`}
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[440px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">#</th>
                    <th className="py-2.5 px-3">Generator</th>
                    <th className="py-2.5 px-3 text-right">Hours</th>
                    <th className="py-2.5 px-3 text-right">Next Service</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-[13px]">
                  {metrics.serviceAlertRows.map((row) => (
                    <tr
                      key={row.generatorId}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap tabular-nums">
                        {row.code}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {row.capacityLabel}
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-right whitespace-nowrap tabular-nums">
                        {row.currentHours.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-right whitespace-nowrap tabular-nums">
                        {row.nextServiceHours !== null
                          ? `${row.nextServiceHours.toLocaleString("en-IN")} hrs`
                          : "—"}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          title={row.detail}
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                            getServiceBadgeClass(row.status)
                          )}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
