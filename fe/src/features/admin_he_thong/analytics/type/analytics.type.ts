export interface DailyRevenuePoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
  vietqrRevenue: number;
  cashRevenue: number;
}

export interface BranchComparisonItem {
  storeId: string;
  storeName: string;
  storeCode: string;
  revenue: number;
  orders: number;
  avgRating: number;
  reviewCount: number;
  lowStockCount: number;
}

export interface BreakdownItem {
  method?: string;
  source?: string;
  label: string;
  revenue: number;
  count: number;
  percent: number;
}

export interface TopProductItem {
  name: string;
  quantity: number;
  revenue: number;
}

export interface RatingDistributionItem {
  star: number;
  count: number;
  percent: number;
}

export interface ChainAnalyticsOverview {
  period: {
    days: number;
    startDate: string;
    endDate: string;
  };
  summary: {
    totalRevenue: number;
    completedOrders: number;
    pendingOrders: number;
    cancelledOrders: number;
    avgOrderValue: number;
    totalProcurementCost: number;
    purchaseOrdersCount: number;
    inventoryValue: number;
    lowStockCount: number;
    activeStoresCount: number;
    activeStaffCount: number;
    avgRating: number;
    totalReviews: number;
  };
  dailyRevenueTrend: DailyRevenuePoint[];
  branchComparison: BranchComparisonItem[];
  paymentMethodBreakdown: BreakdownItem[];
  orderSourceBreakdown: BreakdownItem[];
  topProducts: TopProductItem[];
  ratingDistribution: RatingDistributionItem[];
}
