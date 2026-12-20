"use client";

import React, { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { ReturnRecord } from "@/lib/db/schema";

interface DeleteReturnModalProps {
  returnRecord: ReturnRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (id: number) => Promise<void>;
}

export function DeleteReturnModal({
  returnRecord,
  isOpen,
  onClose,
  onConfirm,
}: DeleteReturnModalProps) {
  const [loading, setLoading] = useState(false);

  if (!isOpen || !returnRecord) return null;

  const handleDelete = async () => {
    setLoading(true);
    try {
      await onConfirm(returnRecord.id);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-transport-title"
    >
      <div className="bg-white w-full max-w-md rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-slate-200">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-rose-600 block mb-1">
              Irreversible Action
            </span>
            <h3
              id="delete-transport-title"
              className="text-lg font-bold text-slate-900"
            >
              Delete Transport Record
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Confirm permanent removal of this transport and handover record. This action cannot be undone.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs space-y-1">
            <div className="font-semibold text-slate-900">
              <span className="font-mono">{returnRecord.orderNumber}</span> &mdash; {returnRecord.customerName}
            </div>
            <div className="text-slate-500">
              {returnRecord.generatorCode} &bull; {returnRecord.siteLocation}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-lg shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>Delete Record</span>
          </button>
        </div>
      </div>
    </div>
  );
}
