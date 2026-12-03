import { AnalyticsGetRepository } from '../repositories/analytics.get.repository.js';

export interface ChainAnalyticsParams {
  days?: number;
  storeId?: string;
}

export class AnalyticsGetService {
  private repo: AnalyticsGetRepository;

  constructor() {
    this.repo = new AnalyticsGetRepository();
  }

  async execute(params: ChainAnalyticsParams) {
    const days = Math.min(365, Math.max(1, Number(params.days || 30)));
    const endDate = new Date();
    const startDate = new Date(endDate);
    startDate.setHours(0, 0, 0, 0);
    startDate.setDate(startDate.getDate() - (days - 1));

    const { stores, orders, materials, purchaseOrders, users, reviews } =
      await this.repo.fetchRawChainData({
        startDate,
        endDate,
        storeId: params.storeId,
      });

    // 1. Tổng hợp đơn hàng thực tế
    const completedOrders = orders.filter((o: any) => o.payment_status === 'COMPLETED');
    const pendingOrders = orders.filter((o: any) => o.payment_status === 'PENDING');
    const cancelledOrders = orders.filter((o: any) => o.payment_status === 'CANCELLED');

    const totalRevenue = completedOrders.reduce(
      (sum: number, o: any) => sum + Number(o.final_amount || 0),
      0
    );
    const avgOrderValue =
      completedOrders.length > 0 ? Math.round(totalRevenue / completedOrders.length) : 0;

    // 2. Chi phí thu mua PO thực tế
    const validPOs = purchaseOrders.filter((po: any) => po.status !== 'CANCELLED');
    const totalProcurementCost = validPOs.reduce(
      (sum: number, po: any) => sum + Number(po.total_estimated_cost || 0),
      0
    );

    // 3. Tồn kho & cảnh báo thiếu
    let inventoryValue = 0;
    let lowStockCount = 0;
    const lowStockByStore = new Map<string, number>();

    for (const mat of materials as any[]) {
      const qty = Number(mat.quantity_in_stock || 0);
      const min = Number(mat.min_threshold || 0);
      const cost = Number(mat.cost_per_unit || 0);
      inventoryValue += qty * cost;
      if (qty <= min) {
        lowStockCount += 1;
        if (mat.store_id) {
          const sid = String(mat.store_id);
          lowStockByStore.set(sid, (lowStockByStore.get(sid) || 0) + 1);
        }
      }
    }

    // 4. Đánh giá khách hàng thực tế
    const totalReviews = reviews.length;
    const avgRating =
      totalReviews > 0
        ? Number(
            (
              reviews.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) /
              totalReviews
            ).toFixed(2)
          )
        : 0;

    const ratingCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    const reviewStatsByStore = new Map<string, { sum: number; count: number }>();
    for (const r of reviews as any[]) {
      const star = Math.min(5, Math.max(1, Math.round(Number(r.rating || 5))));
      ratingCounts[star] = (ratingCounts[star] || 0) + 1;
      if (r.store_id) {
        const sid = String(r.store_id);
        const cur = reviewStatsByStore.get(sid) || { sum: 0, count: 0 };
        cur.sum += Number(r.rating || 0);
        cur.count += 1;
        reviewStatsByStore.set(sid, cur);
      }
    }

    const ratingDistribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: ratingCounts[star] || 0,
      percent: totalReviews > 0 ? Math.round(((ratingCounts[star] || 0) / totalReviews) * 100) : 0,
    }));

    // 5. Xu hướng doanh thu theo ngày (lấp đầy toàn bộ các ngày trong khoảng lọc)
    const dailyMap = new Map<
      string,
      {
        date: string;
        label: string;
        revenue: number;
        orders: number;
        vietqrRevenue: number;
        cashRevenue: number;
      }
    >();

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      dailyMap.set(iso, {
        date: iso,
        label,
        revenue: 0,
        orders: 0,
        vietqrRevenue: 0,
        cashRevenue: 0,
      });
    }

    for (const o of completedOrders as any[]) {
      const iso = new Date(o.created_at).toISOString().slice(0, 10);
      const bucket = dailyMap.get(iso);
      if (bucket) {
        const amt = Number(o.final_amount || 0);
        bucket.revenue += amt;
        bucket.orders += 1;
        if (o.payment_method === 'VIETQR') bucket.vietqrRevenue += amt;
        else bucket.cashRevenue += amt;
      }
    }

    const dailyRevenueTrend = Array.from(dailyMap.values());

    // 6. Đối chiếu từng chi nhánh
    const storeOrderMap = new Map<string, { revenue: number; orders: number }>();
    for (const o of completedOrders as any[]) {
      const sid = String(o.store_id);
      const cur = storeOrderMap.get(sid) || { revenue: 0, orders: 0 };
      cur.revenue += Number(o.final_amount || 0);
      cur.orders += 1;
      storeOrderMap.set(sid, cur);
    }

    const branchComparison = (stores as any[])
      .map((s) => {
        const sid = String(s._id);
        const ordStat = storeOrderMap.get(sid) || { revenue: 0, orders: 0 };
        const revStat = reviewStatsByStore.get(sid) || { sum: 0, count: 0 };
        return {
          storeId: sid,
          storeName: s.store_name || 'Chi nhánh',
          storeCode: s.store_code || 'GP',
          revenue: ordStat.revenue,
          orders: ordStat.orders,
          avgRating: revStat.count > 0 ? Number((revStat.sum / revStat.count).toFixed(1)) : 0,
          reviewCount: revStat.count,
          lowStockCount: lowStockByStore.get(sid) || 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    // 7. Tỷ trọng phương thức thanh toán & kênh đặt món
    const methodMap: Record<string, { label: string; revenue: number; count: number }> = {
      VIETQR: { label: 'VietQR / PayOS', revenue: 0, count: 0 },
      CASH: { label: 'Tiền mặt', revenue: 0, count: 0 },
      CARD: { label: 'Thẻ / Khác', revenue: 0, count: 0 },
    };

    const sourceMap: Record<string, { label: string; revenue: number; count: number }> = {
      STAFF_POS: { label: 'Quầy POS Nhân Viên', revenue: 0, count: 0 },
      CUSTOMER_TABLE_QR: { label: 'Khách Quét QR Bàn', revenue: 0, count: 0 },
    };

    const productMap = new Map<string, { name: string; quantity: number; revenue: number }>();

    for (const o of completedOrders as any[]) {
      const amt = Number(o.final_amount || 0);
      const mKey = methodMap[o.payment_method] ? o.payment_method : 'CARD';
      methodMap[mKey].revenue += amt;
      methodMap[mKey].count += 1;

      const sKey = sourceMap[o.order_source] ? o.order_source : 'STAFF_POS';
      sourceMap[sKey].revenue += amt;
      sourceMap[sKey].count += 1;

      if (Array.isArray(o.items)) {
        for (const it of o.items) {
          const itemName = String(it.name || 'Món khác').trim();
          const cur = productMap.get(itemName) || { name: itemName, quantity: 0, revenue: 0 };
          cur.quantity += Number(it.quantity || 1);
          cur.revenue += Number(it.subtotal || 0);
          productMap.set(itemName, cur);
        }
      }
    }

    const paymentMethodBreakdown = Object.entries(methodMap).map(([method, v]) => ({
      method,
      label: v.label,
      revenue: v.revenue,
      count: v.count,
      percent: totalRevenue > 0 ? Math.round((v.revenue / totalRevenue) * 100) : 0,
    }));

    const orderSourceBreakdown = Object.entries(sourceMap).map(([source, v]) => ({
      source,
      label: v.label,
      revenue: v.revenue,
      count: v.count,
      percent: totalRevenue > 0 ? Math.round((v.revenue / totalRevenue) * 100) : 0,
    }));

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    return {
      period: {
        days,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      summary: {
        totalRevenue,
        completedOrders: completedOrders.length,
        pendingOrders: pendingOrders.length,
        cancelledOrders: cancelledOrders.length,
        avgOrderValue,
        totalProcurementCost,
        purchaseOrdersCount: validPOs.length,
        inventoryValue: Math.round(inventoryValue),
        lowStockCount,
        activeStoresCount: stores.length,
        activeStaffCount: users.length,
        avgRating,
        totalReviews,
      },
      dailyRevenueTrend,
      branchComparison,
      paymentMethodBreakdown,
      orderSourceBreakdown,
      topProducts,
      ratingDistribution,
    };
  }
}
