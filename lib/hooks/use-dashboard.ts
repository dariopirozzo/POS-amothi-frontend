"use client";

import { useQuery } from "@tanstack/react-query";

import { getAnalytics, type AnalyticsResponse } from "@/lib/api";

export function useDashboardAnalytics() {
  return useQuery<AnalyticsResponse>({
    queryKey: ["analytics", "dashboard"],
    queryFn: () => getAnalytics(),
  });
}
