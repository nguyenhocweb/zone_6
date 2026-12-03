"use client";

import React, { useState } from "react";
import {
  FiBarChart2,
  FiDollarSign,
  FiShoppingBag,
  FiPackage,
  FiUsers,
  FiStar,
  FiRefreshCw,
  FiLock,
  FiTrendingUp,
  FiAward,
} from "react-icons/fi";
import { useAuth } from "@/features/shared/auth/hook/useAuth";
import { useGetStores } from "@/features/admin_he_thong/store/hook/useGetStores";
import { useChainAnalytics } from "../hook/useChainAnalytics";
import {
  BranchBarChart,
  DonutBreakdownChart,
  RevenueAreaChart,
} from "./AnalyticsSvgCharts";

export const AdminAnalyticsDashboard: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin_he_thong";

  const [days, setDays] = useState<number>(30);
  const [storeId, setStoreId] = useState<string>("ALL");

  const { data: storesData } = useGetStores({ is_active: true });
  const stores = storesData?.stores || [];

  const { data, isLoading, isFetching, refetch } = useChainAnalytics(days, storeId, isAdmin);

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-[#1c1a17] border border-rose-200 dark:border-rose-900/50 rounded-3xl p-10 text-center space-y-3 shadow-sm">
        <FiLock className="text-3xl text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-stone-900 dark:text-[#efe9de]">
          Quyền Truy Cập Bị Hạn Chế
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md mx-auto">
          Dashboard Báo Cáo &amp; Thống Kê Toàn Chuỗi chỉ dành riêng cho tài khoản Admin Hệ Thống.
        </p>
      </div>
    );
  }

  const s = data?.summary;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-[#d4af37] border border-amber-500/20 mb-2">
            <FiBarChart2 className="text-xs" />
            <span>Dữ Liệu Đối Chiếu Thời Gian Thực • Độc Quyền Admin</span>
          </span>
          <h1 className="text-xl md:text-2xl font-bold text-stone-900 dark:text-[#efe9de] tracking-tight">
            Dashboard Báo Cáo &amp; Thống Kê Toàn Chuỗi
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
            Tổng hợp doanh thu thực thu, đơn thu mua PO, tồn kho, nhân sự và đánh giá từ cơ sở dữ liệu thật.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#25221e] border border-stone-200 dark:border-stone-800 text-xs">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  days === d
                    ? "bg-stone-900 text-white dark:bg-[#d4af37] dark:text-stone-950 shadow-xs"
                    : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                {d} ngày
              </button>
            ))}
          </div>

          <select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-stone-50 dark:bg-[#25221e] border border-stone-200 dark:border-stone-800 text-xs font-medium text-stone-800 dark:text-stone-200 outline-none"
          >
            <option value="ALL">Toàn chuỗi ({stores.length} chi nhánh)</option>
            {stores.map((st) => (
              <option key={st.id} value={st.id}>
                {st.store_name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="p-2.5 rounded-xl bg-stone-100 dark:bg-[#25221e] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-800 transition cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <FiRefreshCw className={`text-sm ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {isLoading || !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {/* 6 KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>Tổng Doanh Thu Thực Thu</span>
                <FiDollarSign className="text-amber-600 dark:text-[#d4af37] text-base" />
              </div>
              <div className="text-2xl font-mono font-black text-stone-900 dark:text-[#efe9de] mt-2">
                {s!.totalRevenue.toLocaleString("vi-VN")} đ
              </div>
              <p className="text-[11px] text-stone-400 mt-1">
                Giá trị đơn TB: {s!.avgOrderValue.toLocaleString("vi-VN")} đ
              </p>
            </div>

            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>Đơn Hàng Hoàn Thành</span>
                <FiShoppingBag className="text-emerald-500 text-base" />
              </div>
              <div className="text-2xl font-mono font-black text-stone-900 dark:text-[#efe9de] mt-2">
                {s!.completedOrders.toLocaleString("vi-VN")} đơn
              </div>
              <p className="text-[11px] text-stone-400 mt-1">
                Chờ xử lý: {s!.pendingOrders} • Đã hủy: {s!.cancelledOrders}
              </p>
            </div>

            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>Chi Phí Thu Mua PO</span>
                <FiTrendingUp className="text-sky-500 text-base" />
              </div>
              <div className="text-2xl font-mono font-black text-stone-900 dark:text-[#efe9de] mt-2">
                {s!.totalProcurementCost.toLocaleString("vi-VN")} đ
              </div>
              <p className="text-[11px] text-stone-400 mt-1">
                Tổng số đơn thu mua: {s!.purchaseOrdersCount} phiếu PO
              </p>
            </div>

            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>Giá Trị Tồn Kho Hiện Tại</span>
                <FiPackage className="text-amber-500 text-base" />
              </div>
              <div className="text-2xl font-mono font-black text-stone-900 dark:text-[#efe9de] mt-2">
                {s!.inventoryValue.toLocaleString("vi-VN")} đ
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                {s!.lowStockCount} vật liệu dưới ngưỡng an toàn
              </p>
            </div>

            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>Quy Mô Nhân Sự &amp; Cơ Sở</span>
                <FiUsers className="text-indigo-500 text-base" />
              </div>
              <div className="text-2xl font-mono font-black text-stone-900 dark:text-[#efe9de] mt-2">
                {s!.activeStaffCount} nhân sự
              </div>
              <p className="text-[11px] text-stone-400 mt-1">
                Đang vận hành tại {s!.activeStoresCount} chi nhánh
              </p>
            </div>

            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>Điểm Hài Lòng Khách Hàng</span>
                <FiStar className="text-amber-500 text-base" />
              </div>
              <div className="text-2xl font-mono font-black text-stone-900 dark:text-[#efe9de] mt-2">
                {s!.avgRating} / 5.0 ★
              </div>
              <p className="text-[11px] text-stone-400 mt-1">
                Từ {s!.totalReviews} lượt đánh giá đã xác thực
              </p>
            </div>
          </div>

          {/* Row 1: Revenue Area Chart + Branch Bar Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#efe9de]">
                Biểu Đồ Doanh Thu Theo Ngày ({days} ngày qua)
              </h3>
              <RevenueAreaChart data={data.dailyRevenueTrend} />
            </div>

            <div className="xl:col-span-5 bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#efe9de]">
                Đối Chiếu Doanh Thu Theo Chi Nhánh
              </h3>
              <BranchBarChart data={data.branchComparison} />
            </div>
          </div>

          {/* Row 2: 2 Donut Charts + Rating Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#efe9de]">
                Phương Thức Thanh Toán
              </h3>
              <DonutBreakdownChart
                items={data.paymentMethodBreakdown}
                centerLabel="Tổng thu"
              />
            </div>

            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#efe9de]">
                Kênh Đặt Món (POS vs QR Bàn)
              </h3>
              <DonutBreakdownChart
                items={data.orderSourceBreakdown}
                centerLabel="Theo kênh"
              />
            </div>

            <div className="bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#efe9de]">
                Phân Bổ Đánh Giá Khách Hàng
              </h3>
              <div className="space-y-2.5 pt-1">
                {data.ratingDistribution.map((r) => (
                  <div key={r.star} className="flex items-center gap-2.5 text-xs">
                    <span className="w-8 font-mono font-bold text-amber-600 dark:text-[#d4af37]">
                      {r.star}★
                    </span>
                    <div className="flex-1 h-2.5 rounded-full bg-stone-100 dark:bg-[#25221e] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-500 dark:bg-[#d4af37]"
                        style={{ width: `${r.percent}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-mono text-[11px] text-stone-500 dark:text-stone-400">
                      {r.count} ({r.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Top Products + Branch Comparison Table */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-5 bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#efe9de] flex items-center gap-2">
                <FiAward className="text-amber-500" />
                <span>Top Đồ Uống Bán Chạy Nhất</span>
              </h3>
              {data.topProducts.length === 0 ? (
                <p className="text-xs text-stone-400 py-8 text-center">
                  Chưa có dữ liệu bán hàng trong kỳ này.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.topProducts.map((prod, idx) => {
                    const maxP = data.topProducts[0]?.revenue || 1;
                    const pct = Math.max(6, Math.round((prod.revenue / maxP) * 100));
                    return (
                      <div key={prod.name} className="space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-stone-800 dark:text-stone-200 truncate">
                            {idx + 1}. {prod.name}
                          </span>
                          <span className="font-mono text-amber-700 dark:text-[#d4af37] shrink-0">
                            {prod.quantity} ly • {prod.revenue.toLocaleString("vi-VN")} đ
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-[#25221e] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500/80"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="xl:col-span-7 bg-white dark:bg-[#1c1a17] border border-stone-200/80 dark:border-stone-800 rounded-3xl p-5 shadow-sm space-y-3 overflow-hidden">
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#efe9de]">
                Bảng Đối Chiếu Chi Tiết Từng Chi Nhánh
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-stone-800 text-[11px] uppercase text-stone-500 dark:text-stone-400">
                      <th className="py-2.5 pr-3">Chi nhánh</th>
                      <th className="py-2.5 px-3 text-right">Doanh thu</th>
                      <th className="py-2.5 px-3 text-right">Đơn hàng</th>
                      <th className="py-2.5 px-3 text-center">Kho thấp</th>
                      <th className="py-2.5 pl-3 text-right">Đánh giá TB</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {data.branchComparison.map((b) => (
                      <tr key={b.storeId} className="hover:bg-stone-50/70 dark:hover:bg-[#25221e]/40">
                        <td className="py-2.5 pr-3 font-semibold text-stone-900 dark:text-stone-100">
                          {b.storeName}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700 dark:text-[#d4af37]">
                          {b.revenue.toLocaleString("vi-VN")} đ
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">{b.orders}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              b.lowStockCount > 0
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            }`}
                          >
                            {b.lowStockCount}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono">
                          {b.avgRating > 0 ? `${b.avgRating}★ (${b.reviewCount})` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
