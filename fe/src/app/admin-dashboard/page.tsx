import React from "react";
import { Metadata } from "next";
import { AdminAnalyticsDashboard } from "@/features/admin_he_thong/analytics/component/AdminAnalyticsDashboard";

export const instant = false;

export const metadata: Metadata = {
  title: "Báo Cáo & Thống Kê Toàn Chuỗi | Go Cà Phê",
  description: "Dashboard báo cáo doanh thu, đơn hàng, tồn kho và đánh giá toàn chuỗi dành riêng cho Admin Hệ Thống",
};

export default function AdminDashboardPage() {
  return <AdminAnalyticsDashboard />;
}
