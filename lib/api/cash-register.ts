import { apiRequest } from "@/lib/api/client";
import { type CashStatus } from "@/lib/api/types";

export function getCashStatus() {
  return apiRequest<CashStatus>("/cash-register");
}

export function openCashRegister() {
  return apiRequest<CashStatus>("/cash-register/open", {
    method: "POST",
  });
}

export function closeCashRegister(actualCash: number) {
  return apiRequest<CashStatus>("/cash-register/close", {
    method: "POST",
    body: { actualCash },
  });
}
