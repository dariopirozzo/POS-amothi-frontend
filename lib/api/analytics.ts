import { apiRequest } from "@/lib/api/client";
import { type AnalyticsResponse } from "@/lib/api/types";

export function getAnalytics() {
  return apiRequest<AnalyticsResponse>("/analytics");
}

export function getSalesByProduct() {
  return apiRequest<Array<{ product: string; amount: number }>>(
    "/analytics/sales-by-product",
  );
}

export function getSalesByDay() {
  return apiRequest<Array<{ day: string; amount: number }>>("/analytics/sales-by-day");
}

export function getProfitMargins() {
  return apiRequest<Array<{ product: string; amount: number }>>(
    "/analytics/profit-margins",
  );
}
