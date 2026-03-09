"use client";

import { useQuery } from "@tanstack/react-query";

import { getAnalytics, type AnalyticsResponse } from "@/lib/api";

const FALLBACK_ANALYTICS: AnalyticsResponse = {
  metrics: {
    todaySales: 1240,
    monthSales: 21540,
    lowStockProducts: 6,
    topSellingProduct: "Sparkling Water 500ml",
  },
  salesByDay: [
    { day: "Mon", amount: 320 },
    { day: "Tue", amount: 480 },
    { day: "Wed", amount: 410 },
    { day: "Thu", amount: 560 },
    { day: "Fri", amount: 700 },
    { day: "Sat", amount: 920 },
    { day: "Sun", amount: 430 },
  ],
  topProducts: [
    { product: "Sparkling Water", amount: 940 },
    { product: "Chocolate Bar", amount: 830 },
    { product: "Coffee Beans", amount: 760 },
    { product: "Oat Milk", amount: 640 },
  ],
  profitMargins: [
    { product: "Coffee Beans", amount: 41 },
    { product: "Sparkling Water", amount: 32 },
    { product: "Oat Milk", amount: 28 },
    { product: "Chocolate Bar", amount: 25 },
  ],
};

export function useDashboardAnalytics() {
  return useQuery<AnalyticsResponse>({
    queryKey: ["analytics", "dashboard"],
    queryFn: async () => {
      try {
        return await getAnalytics();
      } catch {
        return FALLBACK_ANALYTICS;
      }
    },
  });
}
