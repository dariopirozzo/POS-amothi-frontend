import { apiRequest } from "@/lib/api/client";
import { type CreateSaleInput } from "@/lib/api/types";

export function createSale(payload: CreateSaleInput) {
  return apiRequest<{ id: string; status: string }>("/sales", {
    method: "POST",
    body: payload,
  });
}

export function getTodaysSales() {
  return apiRequest<{ total: number; transactions: number }>("/sales/today");
}
