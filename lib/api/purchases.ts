import { apiRequest } from "@/lib/api/client";
import { type CreatePurchaseInput } from "@/lib/api/types";

export function createPurchase(payload: CreatePurchaseInput) {
  return apiRequest<{ id: string; status: string }>("/purchases", {
    method: "POST",
    body: payload,
  });
}
