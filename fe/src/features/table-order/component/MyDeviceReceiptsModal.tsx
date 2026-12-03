'use client';

import React, { useState } from 'react';
import { FaTimes, FaReceipt, FaDownload, FaDesktop, FaArrowLeft } from 'react-icons/fa';
import { toast } from 'sonner';
import { TableOrderResult, TableStoreInfo } from '../type/table-order.type';
import { downloadOrderReceiptPng } from '../utils/receipt-download';
import { TablePaidReceiptView } from './TablePaidReceiptView';

interface MyDeviceReceiptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientIp: string;
  receipts: TableOrderResult[];
  storeInfo?: TableStoreInfo;
}

export const MyDeviceReceiptsModal: React.FC<MyDeviceReceiptsModalProps> = ({
  isOpen,
  onClose,
  clientIp,
  receipts,
  storeInfo,
}) => {
  const [selectedOrder, setSelectedOrder] = useState<TableOrderResult | null>(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#12141a] border border-stone-200 dark:border-[#d4af37]/40 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-stone-200 dark:border-[#212532] flex items-center justify-between bg-stone-50 dark:bg-[#181b24]/60">
          <div className="flex items-center gap-2">
            {selectedOrder ? (
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-7 h-7 rounded-full bg-stone-200 dark:bg-[#212532] text-stone-700 dark:text-white flex items-center justify-center text-xs cursor-pointer"
              >
                <FaArrowLeft />
              </button>
            ) : (
              <FaReceipt className="text-amber-600 dark:text-[#d4af37]" />
            )}
            <div>
              <h3 className="text-sm font-extrabold text-stone-900 dark:text-white">
                {selectedOrder ? `Hóa Đơn #${selectedOrder.orderCode}` : 'Hóa Đơn Của Máy Này'}
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-[#a0a5b5] flex items-center gap-1">
                <FaDesktop className="text-[10px]" />
                <span>IP máy: {clientIp || 'Đang xác định'}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedOrder(null);
              onClose();
            }}
            className="w-7 h-7 rounded-full bg-stone-200/80 dark:bg-[#181b24] text-stone-500 dark:text-[#a0a5b5] hover:text-stone-900 dark:hover:text-white flex items-center justify-center text-xs cursor-pointer"
          >
            <FaTimes />
          </button>
        </div>

        {selectedOrder ? (
          <TablePaidReceiptView
            order={selectedOrder}
            storeInfo={storeInfo}
            closeLabel="Quay Lại Danh Sách"
            onClose={() => setSelectedOrder(null)}
          />
        ) : (
          <div className="p-4 space-y-3 overflow-y-auto">
            {receipts.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-xs text-stone-500 dark:text-[#a0a5b5]">
                <FaReceipt className="text-3xl text-stone-400 dark:text-stone-600 mx-auto" />
                <p>Chưa có hóa đơn nào được tạo từ thiết bị / IP này trong 24h qua.</p>
              </div>
            ) : (
              receipts.map((ord) => {
                const isPaid = ord.paymentStatus === 'COMPLETED';
                return (
                  <div
                    key={ord.id || ord.orderCode}
                    className="p-3.5 rounded-2xl bg-stone-50 dark:bg-[#181b24] border border-stone-200 dark:border-[#262b3a] hover:border-amber-500/50 dark:hover:border-[#d4af37]/40 transition space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono font-bold text-amber-700 dark:text-[#d4af37]">
                          {ord.orderCode}
                        </p>
                        <p className="text-[11px] text-stone-500 dark:text-[#a0a5b5]">
                          {ord.tableNumber || 'Tại bàn'} •{' '}
                          {new Date(ord.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPaid
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                            : ord.paymentStatus === 'CANCELLED'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {isPaid
                          ? 'Đã thanh toán'
                          : ord.paymentStatus === 'CANCELLED'
                          ? 'Đã hủy'
                          : 'Chờ thanh toán'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-[#262b3a]">
                      <span className="text-sm font-mono font-black text-stone-900 dark:text-white">
                        {Number(ord.finalAmount || 0).toLocaleString('vi-VN')} đ
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="px-3 py-1.5 rounded-xl bg-stone-200/80 dark:bg-[#212532] text-stone-800 dark:text-white text-[11px] font-semibold hover:bg-stone-300 dark:hover:bg-[#2c3142] cursor-pointer"
                        >
                          Xem hóa đơn
                        </button>
                        {isPaid && (
                          <button
                            type="button"
                            onClick={() => {
                              downloadOrderReceiptPng(ord, storeInfo);
                              toast.success(`Đã tải ${ord.orderCode}.png`);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 dark:bg-[#d4af37] text-stone-950 text-[11px] font-bold flex items-center gap-1 hover:bg-amber-400 dark:hover:bg-[#e5c158] cursor-pointer"
                          >
                            <FaDownload className="text-[10px]" />
                            <span>Tải</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
