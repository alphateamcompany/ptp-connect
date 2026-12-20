"use client";

import React, { useState, useMemo } from "react";
import {
  Plus,
  CheckCircle2,
  Search,
  X,
  Calendar,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { RentalOrder, Customer, Generator } from "@/lib/db/schema";
import type { UserRole } from "@/lib/auth-shared";
import { RentalOrdersTable } from "./rental-orders-table";
import { RentalOrderDetailsModal } from "./rental-order-details-modal";
import { NewRentalOrderModal } from "./new-rental-order-modal";
import { EditRentalOrderModal } from "./edit-rental-order-modal";
import { DeleteRentalOrderModal } from "./delete-rental-order-modal";
import {
  RentalsFilterSortModal,
  RentalFilterSortState,
  DEFAULT_RENTAL_FILTER_SORT,
} from "./rentals-filter-sort-modal";
import {
  createRentalOrder,
  updateRentalOrder,
  markRentalOrderCompleted,
  deleteRentalOrder,
  CreateRentalOrderInput,
} from "@/app/rentals/actions";
import {
  BILLING_COMPANIES,
  getFinancialYear,
  getFinancialYearDateRange,
  getOrderFinancialYear,
} from "@/lib/rentals-calc";

function parseOrderDate(dateStr?: string | null): Date | null {
  if (!dateStr || !dateStr.trim()) return null;
  const s = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(s)) {
    const parts = s.split(/[-/]/).map(Number);
    return new Date(parts[2], parts[1] - 1, parts[0]);
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function toYMD(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateRange(preset: string): { from: string; to: string } | null {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  if (preset === "Today") {
    const todayStr = `${y}-${String(m + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return { from: todayStr, to: todayStr };
  }
  if (preset === "ThisMonth") {
    const fromStr = `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const lastDay = new Date(y, m + 1, 0).getDate();
    const toStr = `${y}-${String(m + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    return { from: fromStr, to: toStr };
  }
  if (preset === "LastMonth") {
    const prevMonthDate = new Date(y, m - 1, 1);
    const py = prevMonthDate.getFullYear();
    const pm = prevMonthDate.getMonth();
    const fromStr = `${py}-${String(pm + 1).padStart(2, "0")}-01`;
    const lastDay = new Date(py, pm + 1, 0).getDate();
    const toStr = `${py}-${String(pm + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    return { from: fromStr, to: toStr };
  }
  if (preset === "ThisFY") {
    return getFinancialYearDateRange(getFinancialYear(now));
  }
  if (preset === "LastFY") {
    const currentFy = getFinancialYear(now);
    const startYear = Number(currentFy.slice(0, 4)) - 1;
    const prevFy = `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
    return getFinancialYearDateRange(prevFy);
  }
  if (preset === "ThisYear") {
    return { from: `${y}-01-01`, to: `${y}-12-31` };
  }
  return null;
}

interface RentalsViewProps {
  initialOrders: RentalOrder[];
  customers: Customer[];
  generators: Generator[];
  initialSearch?: string;
  userRole?: UserRole;
}

export function RentalsView({
  initialOrders,
  customers: initialCustomers,
  generators: initialGenerators,
  initialSearch = "",
  userRole = "admin",
}: RentalsViewProps) {
  const isAdmin = userRole === "admin" || userRole === "manager";
  const [orders, setOrders] = useState<RentalOrder[]>(initialOrders);
  const [prevInitialOrders, setPrevInitialOrders] = useState(initialOrders);
  if (prevInitialOrders !== initialOrders) {
    setPrevInitialOrders(initialOrders);
    setOrders(initialOrders);
  }

  const [extraCustomers, setExtraCustomers] = useState<Customer[]>([]);
  const customers = useMemo(() => {
    const existingIds = new Set(initialCustomers.map((c) => c.id));
    return [...extraCustomers.filter((c) => !existingIds.has(c.id)), ...initialCustomers];
  }, [extraCustomers, initialCustomers]);

  const [extraGenerators, setExtraGenerators] = useState<Generator[]>([]);
  const generators = useMemo(() => {
    const existingIds = new Set(initialGenerators.map((g) => g.id));
    return [...extraGenerators.filter((g) => !existingIds.has(g.id)), ...initialGenerators];
  }, [extraGenerators, initialGenerators]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [orderToEdit, setOrderToEdit] = useState<RentalOrder | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<RentalOrder | null>(null);
  const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<RentalOrder | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Search, Filter, and Sort states
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [prevInitialSearch, setPrevInitialSearch] = useState(initialSearch);
  if (prevInitialSearch !== initialSearch) {
    setPrevInitialSearch(initialSearch);
    setSearchQuery(initialSearch);
  }
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [billingCompanyFilter, setBillingCompanyFilter] = useState("All");
  const [financialYearFilter, setFinancialYearFilter] = useState("All");
  const [dateFilterPreset, setDateFilterPreset] = useState("All");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [dateFilterMode, setDateFilterMode] = useState<"active" | "start">("active");
  const [sortBy, setSortBy] = useState("order_asc");

  const billingCompanyOptions = useMemo(() => [...BILLING_COMPANIES], []);

  const financialYearOptions = useMemo(() => {
    const fySet = new Set<string>([getFinancialYear()]);
    for (const o of orders) {
      fySet.add(getOrderFinancialYear(o));
    }
    return Array.from(fySet).sort((a, b) => b.localeCompare(a));
  }, [orders]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleCreateOrder = async (data: CreateRentalOrderInput) => {
    const res = await createRentalOrder(data);
    if (res.success && res.data) {
      const created = res.data as RentalOrder;
      setOrders((prev) => [...prev, created]);
      showNotification(`Rental order ${created.orderNumber} created successfully`);
      return { success: true };
    }
    return { success: false, error: res.error || "Failed to create rental order" };
  };

  const handleUpdateOrder = async (id: number, data: CreateRentalOrderInput) => {
    const res = await updateRentalOrder(id, data);
    if (res.success && res.data) {
      const updated = res.data as RentalOrder;
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? updated : o))
      );
      if (selectedOrderForDetails?.id === id) {
        setSelectedOrderForDetails(updated);
      }
      showNotification(`Rental order ${updated.orderNumber} updated successfully`);
      return { success: true };
    }
    return { success: false, error: res.error || "Failed to update rental order" };
  };

  const handleMarkCompleted = async (id: number) => {
    const res = await markRentalOrderCompleted(id);
    if (res.success && res.data) {
      const updated = res.data as RentalOrder;
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: "Completed" } : o))
      );
      if (selectedOrderForDetails?.id === id) {
        setSelectedOrderForDetails((prev) =>
          prev ? { ...prev, status: "Completed" } : null
        );
      }
      showNotification(`Rental order ${updated.orderNumber} marked as completed`);
    } else {
      alert(res.error || "Failed to mark order completed");
    }
  };

  const handleDeleteConfirm = async (id: number) => {
    const res = await deleteRentalOrder(id);
    if (res.success) {
      setOrders((prev) => prev.filter((o) => o.id !== id));
      if (selectedOrderForDetails?.id === id) {
        setSelectedOrderForDetails(null);
      }
      showNotification("Rental order deleted successfully");
    } else {
      alert(res.error || "Failed to delete rental order");
    }
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter(DEFAULT_RENTAL_FILTER_SORT.statusFilter);
    setTypeFilter(DEFAULT_RENTAL_FILTER_SORT.typeFilter);
    setBillingCompanyFilter(DEFAULT_RENTAL_FILTER_SORT.billingCompanyFilter);
    setFinancialYearFilter(DEFAULT_RENTAL_FILTER_SORT.financialYearFilter);
    setDateFilterPreset(DEFAULT_RENTAL_FILTER_SORT.dateFilterPreset);
    setCustomStartDate(DEFAULT_RENTAL_FILTER_SORT.customStartDate);
    setCustomEndDate(DEFAULT_RENTAL_FILTER_SORT.customEndDate);
    setDateFilterMode(DEFAULT_RENTAL_FILTER_SORT.dateFilterMode);
    setSortBy(DEFAULT_RENTAL_FILTER_SORT.sortBy);
  };

  const handleApplyFilterSort = (next: RentalFilterSortState) => {
    setStatusFilter(next.statusFilter);
    setTypeFilter(next.typeFilter);
    setBillingCompanyFilter(next.billingCompanyFilter);
    setFinancialYearFilter(next.financialYearFilter);
    setDateFilterPreset(next.dateFilterPreset);
    setCustomStartDate(next.customStartDate);
    setCustomEndDate(next.customEndDate);
    setDateFilterMode(next.dateFilterMode);
    setSortBy(next.sortBy);
  };

  const activeFilterSortCount =
    (statusFilter !== "All" ? 1 : 0) +
    (typeFilter !== "All" ? 1 : 0) +
    (billingCompanyFilter !== "All" ? 1 : 0) +
    (financialYearFilter !== "All" ? 1 : 0) +
    (dateFilterPreset !== "All" || customStartDate !== "" || customEndDate !== "" ? 1 : 0) +
    (sortBy !== "order_asc" ? 1 : 0);

  const hasActiveFilters = searchQuery.trim() !== "" || activeFilterSortCount > 0;

  // Filtered and Sorted Orders
  const filteredAndSortedOrders = useMemo(() => {
    let result = [...orders];

    // 1. Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          (o.billingCompany && o.billingCompany.toLowerCase().includes(q)) ||
          o.generatorName.toLowerCase().includes(q) ||
          (o.generatorKva && o.generatorKva.toLowerCase().includes(q)) ||
          (o.siteLocation && o.siteLocation.toLowerCase().includes(q)) ||
          (o.rentalType && o.rentalType.toLowerCase().includes(q))
      );
    }

    // 2. Billing Company Filter
    if (billingCompanyFilter !== "All") {
      result = result.filter(
        (o) => o.billingCompany?.toLowerCase() === billingCompanyFilter.toLowerCase()
      );
    }

    // 2b. Financial Year Filter
    if (financialYearFilter !== "All") {
      result = result.filter(
        (o) => getOrderFinancialYear(o) === financialYearFilter
      );
    }

    // 3. Status Filter
    if (statusFilter !== "All") {
      result = result.filter(
        (o) => o.status.toLowerCase() === statusFilter.toLowerCase()
      );
    }

    // 4. Rental Type Filter
    if (typeFilter !== "All") {
      result = result.filter(
        (o) => o.rentalType?.toLowerCase() === typeFilter.toLowerCase()
      );
    }

    // 5. Date Filter
    if (dateFilterPreset !== "All" || customStartDate || customEndDate) {
      let fromStr = customStartDate;
      let toStr = customEndDate;

      if (dateFilterPreset !== "Custom" && dateFilterPreset !== "All") {
        const range = getDateRange(dateFilterPreset);
        if (range) {
          fromStr = range.from;
          toStr = range.to;
        }
      }

      if (fromStr || toStr) {
        result = result.filter((o) => {
          const startDateParsed = parseOrderDate(o.startDate);
          const endDateParsed = parseOrderDate(o.endDate);

          const startYMD = startDateParsed ? toYMD(startDateParsed) : o.startDate?.trim();
          const endYMD = endDateParsed ? toYMD(endDateParsed) : (o.endDate?.trim() || startYMD);

          if (!startYMD) return false;

          if (dateFilterMode === "start") {
            if (fromStr && startYMD < fromStr) return false;
            if (toStr && startYMD > toStr) return false;
            return true;
          } else {
            // "active" in range:
            if (fromStr && endYMD && endYMD < fromStr) return false;
            if (toStr && startYMD > toStr) return false;
            return true;
          }
        });
      }
    }

    // 6. Sorting
    result.sort((a, b) => {
      if (sortBy === "order_asc") {
        return a.orderNumber.localeCompare(b.orderNumber, undefined, { numeric: true });
      }
      if (sortBy === "order_desc") {
        return b.orderNumber.localeCompare(a.orderNumber, undefined, { numeric: true });
      }
      if (sortBy === "total_desc") {
        return Number(b.totalAmount || 0) - Number(a.totalAmount || 0);
      }
      if (sortBy === "total_asc") {
        return Number(a.totalAmount || 0) - Number(b.totalAmount || 0);
      }
      if (sortBy === "customer_asc") {
        return a.customerName.localeCompare(b.customerName);
      }
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return 0;
    });

    return result;
  }, [
    orders,
    searchQuery,
    statusFilter,
    typeFilter,
    billingCompanyFilter,
    financialYearFilter,
    dateFilterPreset,
    customStartDate,
    customEndDate,
    dateFilterMode,
    sortBy,
  ]);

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
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Rental Orders
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Create and manage rental agreements
          </p>
        </div>
        {/* Full "New Rental Order" button — desktop only */}
        {isAdmin && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="hidden sm:inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New Rental Order</span>
          </button>
        )}
      </div>

      {/* Search bar + single Filter & Sort modal trigger button */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order ID, customer, site, generator..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200/90 bg-white text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all shadow-2xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full cursor-pointer"
              title="Clear search"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative shrink-0">
          <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <select
            value={financialYearFilter}
            onChange={(e) => setFinancialYearFilter(e.target.value)}
            aria-label="Filter by Financial Year"
            className={`pl-9 pr-8 py-2.5 rounded-xl border text-sm font-semibold transition-all shadow-2xs cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-[#083a60] ${
              financialYearFilter !== "All"
                ? "border-[#083a60] bg-blue-50/70 text-[#083a60]"
                : "border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <option value="All">All FY</option>
            {financialYearOptions.map((fy) => (
              <option key={fy} value={fy}>
                FY {fy}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>

        <button
          type="button"
          onClick={() => setIsFilterModalOpen(true)}
          className={`inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all shadow-2xs shrink-0 cursor-pointer ${
            activeFilterSortCount > 0
              ? "border-[#083a60] bg-blue-50/70 text-[#083a60] hover:bg-blue-50"
              : "border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50"
          }`}
          title="Filter & Sort Options"
          aria-label="Filter and Sort Options"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span className="hidden sm:inline">Filter & Sort</span>
          {activeFilterSortCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#083a60] text-white text-[11px] font-bold">
              {activeFilterSortCount}
            </span>
          )}
        </button>

        {/* Compact "+ Add" button — mobile only */}
        {isAdmin && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex sm:hidden items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add</span>
          </button>
        )}
      </div>

      {/* Sub-bar: Results summary & active filter indicators */}
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 px-1 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            Showing <strong className="text-slate-700">{filteredAndSortedOrders.length}</strong> of{" "}
            <strong className="text-slate-700">{orders.length}</strong> orders
          </span>
          {statusFilter !== "All" && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-[#083a60] border border-blue-100 font-semibold text-[11px]">
              Status: {statusFilter}
            </span>
          )}
          {typeFilter !== "All" && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-[#083a60] border border-blue-100 font-semibold text-[11px]">
              Type: {typeFilter}
            </span>
          )}
          {billingCompanyFilter !== "All" && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-[#083a60] border border-blue-100 font-semibold text-[11px]">
              Company: {billingCompanyFilter}
            </span>
          )}
          {financialYearFilter !== "All" && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-[#083a60] border border-blue-100 font-semibold text-[11px]">
              FY {financialYearFilter}
            </span>
          )}
          {(dateFilterPreset !== "All" || customStartDate || customEndDate) && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-[#083a60] border border-blue-100 font-semibold text-[11px]">
              <Calendar className="w-3 h-3 text-[#083a60]" />
              {dateFilterPreset === "Custom" || customStartDate || customEndDate
                ? `${customStartDate || "Start"} to ${customEndDate || "End"}`
                : dateFilterPreset === "ThisMonth"
                ? "This Month"
                : dateFilterPreset === "LastMonth"
                ? "Last Month"
                : dateFilterPreset === "ThisFY"
                ? "This FY (Apr–Mar)"
                : dateFilterPreset === "LastFY"
                ? "Last FY"
                : dateFilterPreset === "ThisYear"
                ? "This Year (Jan–Dec)"
                : dateFilterPreset}
            </span>
          )}
          {sortBy !== "order_asc" && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-[11px]">
              Sorted:{" "}
              {sortBy === "order_desc"
                ? "Order ID (Desc)"
                : sortBy === "total_desc"
                ? "Total: High to Low"
                : sortBy === "total_asc"
                ? "Total: Low to High"
                : sortBy === "customer_asc"
                ? "Customer (A-Z)"
                : sortBy === "newest"
                ? "Newest First"
                : sortBy}
            </span>
          )}
          {activeFilterSortCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[#083a60] hover:underline font-semibold cursor-pointer ml-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Table View or Empty State */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-2xs">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Rental Agreements Ledger
          </span>
          <h3 className="text-base font-semibold text-slate-900">
            No rental orders yet
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Get started by creating your first rental agreement for a customer.
          </p>
          {isAdmin && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Rental Order
            </button>
          )}
        </div>
      ) : filteredAndSortedOrders.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-2xs">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Rental Agreements Ledger
          </span>
          <h3 className="text-base font-semibold text-slate-900">
            No orders match your filters
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search keywords, status, or rental type filter.
          </p>
          <button
            onClick={handleResetFilters}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-all cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <RentalOrdersTable
          orders={filteredAndSortedOrders}
          totalCount={orders.length}
          onDeleteClick={(ord) => setOrderToDelete(ord)}
          onViewDetails={(ord) => setSelectedOrderForDetails(ord)}
          onEditClick={(ord) => setOrderToEdit(ord)}
          sortBy={sortBy}
          onSortChange={(newSort) => setSortBy(newSort)}
          canManage={isAdmin}
        />
      )}

      {/* Order Details Modal */}
      {selectedOrderForDetails && (
        <RentalOrderDetailsModal
          order={selectedOrderForDetails}
          isOpen={Boolean(selectedOrderForDetails)}
          onClose={() => setSelectedOrderForDetails(null)}
          onMarkCompleted={handleMarkCompleted}
          onDeleteClick={(ord) => {
            setSelectedOrderForDetails(null);
            setOrderToDelete(ord);
          }}
          onEditClick={(ord) => {
            setSelectedOrderForDetails(null);
            setOrderToEdit(ord);
          }}
          canManage={isAdmin}
        />
      )}

      {/* New Rental Order Modal */}
      {isAddModalOpen && (
        <NewRentalOrderModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          customers={customers}
          generators={generators}
          onSubmit={handleCreateOrder}
          onCustomerAdded={(newCust) => setExtraCustomers((prev) => [newCust, ...prev])}
          onGeneratorAdded={(newGen) => setExtraGenerators((prev) => [newGen, ...prev])}
        />
      )}

      {/* Edit Rental Order Modal */}
      {orderToEdit && (
        <EditRentalOrderModal
          order={orderToEdit}
          isOpen={Boolean(orderToEdit)}
          onClose={() => setOrderToEdit(null)}
          customers={customers}
          generators={generators}
          onSubmit={handleUpdateOrder}
          onCustomerAdded={(newCust) => setExtraCustomers((prev) => [newCust, ...prev])}
          onGeneratorAdded={(newGen) => setExtraGenerators((prev) => [newGen, ...prev])}
        />
      )}

      {/* Delete Confirmation Modal */}
      {orderToDelete && (
        <DeleteRentalOrderModal
          order={orderToDelete}
          isOpen={Boolean(orderToDelete)}
          onClose={() => setOrderToDelete(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}

      {/* Filter & Sort Modal */}
      {isFilterModalOpen && (
        <RentalsFilterSortModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          currentFilters={{
            statusFilter,
            typeFilter,
            billingCompanyFilter,
            financialYearFilter,
            dateFilterPreset,
            customStartDate,
            customEndDate,
            dateFilterMode,
            sortBy,
          }}
          onApply={handleApplyFilterSort}
          orders={orders}
          billingCompanyOptions={billingCompanyOptions}
          financialYearOptions={financialYearOptions}
        />
      )}
    </div>
  );
}
