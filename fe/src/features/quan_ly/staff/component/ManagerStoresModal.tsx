'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { FiHome, FiMapPin, FiX } from 'react-icons/fi';
import type { Store } from '@/features/admin_he_thong/store/type/store.type';
import type { StaffItem } from '../type/staff.type';

interface ManagerStoresModalProps {
  staff: StaffItem | null;
  stores: Store[];
  onClose: () => void;
}

export const ManagerStoresModal: React.FC<ManagerStoresModalProps> = ({
  staff,
  stores,
  onClose,
}) => {
  if (!staff || typeof document === 'undefined') return null;

  const storeIds =
    Array.isArray(staff.assigned_stores) && staff.assigned_stores.length > 0
      ? staff.assigned_stores
      : staff.assigned_store_id
      ? [staff.assigned_store_id]
      : [];

  const assignedStoreList = storeIds
    .map((id) => stores.find((s) => s.id === id))
    .filter((s): s is Store => Boolean(s));

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white dark:bg-[#1c1a17] border border-stone-200 dark:border-stone-800 shadow-2xl p-6 space-y-4 text-stone-900 dark:text-[#efe9de]">
        <div className="flex items-center justify-between pb-3 border-b border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-[#d4af37] flex items-center justify-center">
              <FiHome className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">
                Cơ Sở Quản Lý ({storeIds.length} cơ sở)
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {staff.name} • {staff.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-[#25221e] dark:hover:bg-[#2f2b26] text-stone-500 dark:text-stone-400 flex items-center justify-center cursor-pointer"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 max-h-72 overflow-y-auto">
          {assignedStoreList.length === 0 ? (
            <p className="text-xs text-stone-400 text-center py-6">
              Chưa có thông tin chi tiết cơ sở.
            </p>
          ) : (
            assignedStoreList.map((st, idx) => (
              <div
                key={st.id}
                className="p-3.5 rounded-2xl bg-stone-50 dark:bg-[#25221e] border border-stone-200/80 dark:border-stone-800 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-900 dark:text-[#efe9de]">
                    {idx + 1}. {st.store_name}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-[#d4af37] border border-amber-500/20">
                    {st.store_code}
                  </span>
                </div>
                {st.address && (
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1">
                    <FiMapPin className="text-[10px] shrink-0" />
                    <span>{st.address}</span>
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
