"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Plus,
  CheckCircle2,
  X,
  ChevronDown,
} from "lucide-react";
import { InventoryItem } from "@/lib/db/schema";
import {
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  CreateInventoryInput,
} from "@/app/inventory/actions";
import { InventoryTable, formatIndianCurrency } from "./inventory-table";
import { AddInventoryModal } from "./add-inventory-modal";
import { EditInventoryModal } from "./edit-inventory-modal";
import { DeleteInventoryModal } from "./delete-inventory-modal";

interface InventoryViewProps {
  initialItems: InventoryItem[];
  generatorOptions: string[];
}

export function InventoryView({
  initialItems,
  generatorOptions,
}: InventoryViewProps) {
  const [items, setItems] = useState<InventoryItem[]>(initialItems);
  const [prevInitial, setPrevInitial] = useState(initialItems);
  if (prevInitial !== initialItems) {
    setPrevInitial(initialItems);
    setItems(initialItems);
  }

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<InventoryItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Toast notification
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Dynamic metrics from current items list
  const stats = useMemo(() => {
    const totalItems = items.length;
    let totalValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const item of items) {
      const q = Number(item.qtyAvailable) || 0;
      const c = parseFloat(item.unitCost) || 0;
      const r = Number(item.reorderLevel) || 0;
      totalValue += q * c;

      if (q <= 0 || item.status === "Out of Stock") {
        outOfStockCount++;
      } else if (q <= r || item.status === "Low Stock") {
        lowStockCount++;
      }
    }

    return {
      totalItems,
      totalValue,
      lowStockCount,
      outOfStockCount,
    };
  }, [items]);

  // Unique categories for filter
  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.category) set.add(item.category);
    }
    return ["All", ...Array.from(set)];
  }, [items]);

  // Filtered items
  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return items.filter((item) => {
      // Search match
      const matchesSearch =
        !q ||
        item.partNumber?.toLowerCase().includes(q) ||
        item.partName?.toLowerCase().includes(q) ||
        item.model?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.compatibleGenerator?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      // Category filter
      if (categoryFilter !== "All" && item.category !== categoryFilter) {
        return false;
      }

      // Status filter
      if (statusFilter !== "All") {
        const qty = Number(item.qtyAvailable) || 0;
        const reorder = Number(item.reorderLevel) || 0;
        if (statusFilter === "Out of Stock") {
          return qty <= 0 || item.status === "Out of Stock";
        }
        if (statusFilter === "Low Stock") {
          return (qty > 0 && qty <= reorder) || item.status === "Low Stock";
        }
        if (statusFilter === "In Stock") {
          return qty > reorder && item.status !== "Out of Stock" && item.status !== "Low Stock";
        }
      }

      return true;
    });
  }, [items, searchQuery, categoryFilter, statusFilter]);

  // CRUD Handlers
  const handleCreate = async (data: CreateInventoryInput) => {
    const res = await createInventoryItem(data);
    if (res.success && res.data) {
      const created = res.data as InventoryItem;
      setItems((prev) => [created, ...prev]);
      showNotification(`Part "${created.partNumber}" added successfully`);
      return { success: true };
    }
    return {
      success: false,
      error: res.error || "Failed to create inventory item",
    };
  };

  const handleUpdate = async (id: number, data: Partial<CreateInventoryInput>) => {
    const res = await updateInventoryItem(id, data);
    if (res.success && res.data) {
      const updated = res.data as InventoryItem;
      setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
      showNotification(`Part "${updated.partNumber}" updated successfully`);
      return { success: true };
    }
    return {
      success: false,
      error: res.error || "Failed to update inventory item",
    };
  };

  const handleDelete = async (id: number) => {
    const res = await deleteInventoryItem(id);
    if (res.success) {
      setItems((prev) => prev.filter((it) => it.id !== id));
      showNotification("Inventory item deleted successfully");
    } else {
      alert("Error deleting item: " + (res.error || "Unknown error"));
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1500px] mx-auto space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-16 lg:top-6 left-4 right-4 lg:left-auto lg:right-6 z-50 flex items-center gap-2 bg-[#083a60] text-white px-4 py-3 rounded-xl shadow-xl text-sm animate-in slide-in-from-top-4 duration-200 border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 block mb-1">
            Spare Parts &amp; Warehouse Stock
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Inventory
          </h1>
          <p className="text-sm font-normal text-slate-500 mt-1">
            Manage spare parts catalog, stock valuation, reorder thresholds, and generator compatibility
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          <span>Add Part / Item</span>
        </button>
      </div>

      {/* 4 KPI Summary Strip */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Total Parts
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {stats.totalItems}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Distinct catalog SKUs
            </span>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Total Stock Value
            </span>
            <span className="text-2xl lg:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {formatIndianCurrency(stats.totalValue)}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Current inventory valuation
            </span>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Low Stock Alerts
            </span>
            <span
              className={`text-2xl lg:text-3xl font-bold mt-1.5 tabular-nums ${
                stats.lowStockCount > 0 ? "text-amber-700" : "text-slate-900"
              }`}
            >
              {stats.lowStockCount}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              At or below reorder level
            </span>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Out of Stock
            </span>
            <span
              className={`text-2xl lg:text-3xl font-bold mt-1.5 tabular-nums ${
                stats.outOfStockCount > 0 ? "text-rose-700" : "text-slate-900"
              }`}
            >
              {stats.outOfStockCount}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Require immediate reorder
            </span>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by part no., name, model, warehouse (e.g. LF9009, Oil Filter)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Category Dropdown Filter */}
          <div className="sm:w-52">
            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 pr-9 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm font-medium appearance-none focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-all shadow-2xs cursor-pointer"
              >
                <option value="All">All Categories</option>
                {uniqueCategories
                  .filter((c) => c !== "All")
                  .map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.08em] mr-1">
            Status:
          </span>
          {["All", "In Stock", "Low Stock", "Out of Stock"].map((status) => {
            const isActive = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#083a60] text-white shadow-2xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {status}
              </button>
            );
          })}

          {(categoryFilter !== "All" || statusFilter !== "All" || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("All");
                setStatusFilter("All");
                setSearchQuery("");
              }}
              className="text-xs text-[#083a60] hover:underline font-semibold ml-2 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Inventory Table */}
      <InventoryTable
        items={filteredItems}
        onEdit={(item) => setItemToEdit(item)}
        onDelete={(item) => setItemToDelete(item)}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      {/* Add Modal */}
      {isAddModalOpen && (
        <AddInventoryModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={handleCreate}
          generatorOptions={generatorOptions}
        />
      )}

      {/* Edit Modal */}
      {itemToEdit && (
        <EditInventoryModal
          key={`edit-${itemToEdit.id}`}
          item={itemToEdit}
          isOpen={!!itemToEdit}
          onClose={() => setItemToEdit(null)}
          onSubmit={handleUpdate}
          generatorOptions={generatorOptions}
        />
      )}

      {/* Delete Modal */}
      {itemToDelete && (
        <DeleteInventoryModal
          key={`del-${itemToDelete.id}`}
          item={itemToDelete}
          isOpen={!!itemToDelete}
          onClose={() => setItemToDelete(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
