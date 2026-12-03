import axiosClient from "@/core/api/axios-instance";
import type { ChainAnalyticsOverview } from "../type/analytics.type";

export const adminAnalyticsService = {
  async getOverview(params: {
    days?: number;
    storeId?: string;
  }): Promise<ChainAnalyticsOverview> {
    const query: Record<string, string | number> = {
      days: params.days || 30,
    };
    if (params.storeId && params.storeId !== "ALL") {
      query.storeId = params.storeId;
    }
    const res = await axiosClient.get<{ data: ChainAnalyticsOverview }>(
      "/api/v1/admin/analytics/overview",
      { params: query }
    );
    return res.data.data;
  },
};
