'use client';

import React from 'react';
import { FaCheckCircle, FaDownload, FaReceipt, FaDesktop } from 'react-icons/fa';
import { toast } from 'sonner';
import { TableOrderResult, TableStoreInfo } from '../type/table-order.type';
import { downloadOrderReceiptPng } from '../utils/receipt-download';

interface TablePaidReceiptViewProps {
  order: TableOrderResult;
  storeInfo?: TableStoreInfo;
  onClose: () => void;
  closeLabel?: string;
}

export const TablePaidReceiptView: React.FC<TablePaidReceiptViewProps> = ({
  order,
  storeInfo,
  onClose,
  closeLabel = 'Tiếp Tục Xem Thực Đơn',
}) => {
  const safeItems = order.items || [];
  const safeTable = order.tableNumber || 'Bàn Đã Chọn';
  const paidTime = new Date(order.paidAt || order.createdAt).toLocaleString('vi-VN');

  const handleDownload = () => {
    const ok = downloadOrderReceiptPng(order, storeInfo);
    if (ok) {
      toast.success(`Đã tải hóa đơn ${order.orderCode}.png về máy!`);
    } else {
      toast.error('Không thể tạo file hóa đơn trên trình duyệt này.');
    }
  };

  return (
    <div className="p-5 space-y-4 overflow-y-auto max-h-[85vh] text-left">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-2xl mx-auto">
          <FaCheckCircle />
        </div>
        <h3 className="text-base font-black text-stone-900 dark:text-white">
          Thanh Toán Thành Công!
        </h3>
        <p className="text-[11px] text-stone-500 dark:text-[#a0a5b5]">
          Quầy Bar đã nhận đơn và đang pha chế. Bạn có thể tải hóa đơn về máy bên dưới.
        </p>
      </div>

      {/* Khung Hóa Đơn Điện Tử */}
      <div className="bg-stone-50 dark:bg-[#181b24] border border-stone-200 dark:border-[#262b3a] rounded-2xl p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-dashed border-stone-300 dark:border-[#2d3344] pb-2.5">
          <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-[#d4af37]">
            <FaReceipt />
            <span>{storeInfo?.storeName || 'Go Cà Phê'}</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] border border-emerald-500/30">
            ĐÃ THANH TOÁN
          </span>
        </div>

        <div className="space-y-1.5 text-[11px]">
          <div className="flex justify-between gap-2">
            <span className="text-stone-500 dark:text-[#a0a5b5]">Mã hóa đơn:</span>
            <span className="font-mono font-bold text-amber-700 dark:text-[#d4af37]">
              {order.orderCode}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-stone-500 dark:text-[#a0a5b5]">Vị trí bàn:</span>
            <span className="font-semibold text-stone-900 dark:text-white">{safeTable}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-stone-500 dark:text-[#a0a5b5]">Phương thức:</span>
            <span className="font-semibold text-stone-900 dark:text-white">
              {order.paymentMethod === 'CASH' ? 'Tiền mặt tại quầy' : 'VietQR / PayOS'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-stone-500 dark:text-[#a0a5b5]">Thời gian:</span>
            <span className="text-stone-800 dark:text-white">{paidTime}</span>
          </div>
          <div className="flex justify-between gap-2 items-center pt-1">
            <span className="text-stone-500 dark:text-[#a0a5b5] flex items-center gap-1">
              <FaDesktop className="text-[10px]" /> Máy / IP:
            </span>
            <span className="font-mono text-[10px] text-stone-600 dark:text-stone-300 truncate max-w-[200px]">
              {order.deviceName || 'Thiết bị'} • {order.customerIp || 'Đang xác định'}
            </span>
          </div>
        </div>

        <div className="border-t border-dashed border-stone-300 dark:border-[#2d3344] pt-2.5 space-y-2">
          {safeItems.map((it, idx) => (
            <div key={`${it.name}-${idx}`} className="space-y-0.5">
              <div className="flex justify-between gap-2 text-stone-900 dark:text-white font-semibold">
                <span className="truncate">
                  {it.quantity}x {it.name}
                </span>
                <span className="font-mono shrink-0">
                  {Number(it.subtotal || 0).toLocaleString('vi-VN')} đ
                </span>
              </div>
              {it.toppings && it.toppings.length > 0 && (
                <p className="text-[10px] text-stone-500 dark:text-[#a0a5b5] pl-3">
                  + {it.toppings.map((t) => t.name).join(', ')}
                </p>
              )}
              {it.notes && (
                <p className="text-[10px] text-amber-700 dark:text-amber-300/80 italic pl-3">
                  Ghi chú: {it.notes}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-stone-200 dark:border-[#2d3344] pt-2.5 space-y-1.5">
          {(order.vatAmount || 0) > 0 && (
            <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-[#a0a5b5]">
              <span>Thuế VAT ({order.vatRate || 8}%):</span>
              <span className="font-mono">
                +{Number(order.vatAmount || 0).toLocaleString('vi-VN')} đ
              </span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="font-bold text-stone-900 dark:text-white">Tổng thanh toán:</span>
            <span className="text-base font-mono font-black text-amber-700 dark:text-[#d4af37]">
              {Number(order.finalAmount || 0).toLocaleString('vi-VN')} đ
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownload}
          className="w-full py-3 px-4 rounded-xl bg-amber-500 dark:bg-[#d4af37] text-stone-950 font-extrabold text-xs hover:bg-amber-400 dark:hover:bg-[#e5c158] transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <FaDownload />
          <span>Tải Hóa Đơn (PNG)</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 px-4 rounded-xl bg-stone-100 dark:bg-[#181b24] border border-stone-300 dark:border-[#d4af37]/40 text-stone-800 dark:text-[#d4af37] font-bold text-xs hover:bg-stone-200 dark:hover:bg-[#d4af37]/10 transition cursor-pointer"
        >
          {closeLabel}
        </button>
      </div>
    </div>
  );
};
