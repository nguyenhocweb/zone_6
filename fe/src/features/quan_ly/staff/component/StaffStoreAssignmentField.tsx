'use client';

import React from 'react';
import { FiHome, FiLock, FiCheck } from 'react-icons/fi';
import type { UserRole } from '@/features/shared/auth/type/auth.type';
import type { Store } from '@/features/admin_he_thong/store/type/store.type';

interface StaffStoreAssignmentFieldProps {
  role: UserRole;
  currentUserRole?: string;
  fallbackStoreName?: string;
  availableStores: Store[];
  assignedStoreId: string | null;
  assignedStores: string[];
  onChangeSingle: (storeId: string | null) => void;
  onChangeMultiple: (storeIds: string[]) => void;
}

export const StaffStoreAssignmentField: React.FC<StaffStoreAssignmentFieldProps> = ({
  role,
  currentUserRole,
  fallbackStoreName,
  availableStores,
  assignedStoreId,
  assignedStores,
  onChangeSingle,
  onChangeMultiple,
}) => {
  const isLockedSingleStore = currentUserRole === 'truong_ca';
  const isMultiStoreManager = !isLockedSingleStore && role === 'quan_ly';

  const handleToggleStore = (storeId: string) => {
    const exists = assignedStores.includes(storeId);
    const next = exists
      ? assignedStores.filter((id) => id !== storeId)
      : [...assignedStores, storeId];
    onChangeMultiple(next);
  };

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <FiHome className="text-stone-400 text-[11px]" />
          <span>
            {isMultiStoreManager
              ? 'Các cơ sở quản lý (Chọn nhiều cơ sở)'
              : 'Cơ sở / Chi nhánh trực thuộc (Chỉ chọn 1 cơ sở)'}
          </span>
          <span className="text-rose-500">*</span>
        </span>
        {isLockedSingleStore ? (
          <span className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
            <FiLock className="text-[10px] text-stone-400" /> Cố định theo cơ sở của bạn
          </span>
        ) : isMultiStoreManager ? (
          <span className="text-[11px] font-mono text-amber-600 dark:text-[#d4af37]">
            Đã chọn {assignedStores.length} cơ sở
          </span>
        ) : null}
      </label>

      {isLockedSingleStore ? (
        <div className="w-full py-2 px-3 rounded-xl bg-stone-50 dark:bg-[#25221e] border border-stone-200/80 dark:border-stone-700/60 text-xs text-stone-900 dark:text-[#efe9de] font-semibold flex items-center gap-2">
          <FiHome className="text-xs text-stone-400" />
          <span>
            {availableStores.find((s) => s.id === assignedStoreId)?.store_name ||
              fallbackStoreName ||
              'Cơ sở trực thuộc'}
          </span>
        </div>
      ) : isMultiStoreManager ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1">
          {availableStores.map((st) => {
            const checked = assignedStores.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => handleToggleStore(st.id)}
                className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                  checked
                    ? 'border-amber-500 bg-amber-500/10 dark:border-[#d4af37] dark:bg-[#d4af37]/15 text-stone-900 dark:text-[#efe9de]'
                    : 'border-stone-200/80 dark:border-stone-700/60 bg-stone-50 dark:bg-[#25221e] text-stone-600 dark:text-stone-400 hover:border-stone-300 dark:hover:border-stone-600'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{st.store_name}</div>
                  <div className="text-[10px] font-mono text-stone-400">{st.store_code}</div>
                </div>
                <div
                  className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                    checked
                      ? 'bg-amber-500 border-amber-500 dark:bg-[#d4af37] dark:border-[#d4af37] text-stone-950'
                      : 'border-stone-300 dark:border-stone-600'
                  }`}
                >
                  {checked && <FiCheck className="w-3 h-3 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <select
          value={assignedStoreId || ''}
          onChange={(e) => onChangeSingle(e.target.value || null)}
          className="w-full py-2 px-3 rounded-xl bg-stone-50 dark:bg-[#25221e] border border-stone-200/80 dark:border-stone-700/60 text-xs text-stone-900 dark:text-[#efe9de] focus:outline-none focus:border-stone-400 transition cursor-pointer font-medium"
        >
          {availableStores.map((st) => (
            <option
              key={st.id}
              value={st.id}
              className="bg-white dark:bg-[#1c1a17] text-stone-900 dark:text-[#efe9de]"
            >
              {st.store_name} ({st.store_code})
            </option>
          ))}
        </select>
      )}
    </div>
  );
};
