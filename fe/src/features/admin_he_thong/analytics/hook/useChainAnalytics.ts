import { useQuery } from "@tanstack/react-query";
import { adminAnalyticsService } from "../service/analytics.service";

export function useChainAnalytics(days: number, storeId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "analytics", "overview", days, storeId],
    queryFn: () => adminAnalyticsService.getOverview({ days, storeId }),
    enabled,
    staleTime: 60_000,
  });
}
