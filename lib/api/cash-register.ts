import { apiRequest } from "@/lib/api/client";
import {
  type CashRegisterClosure,
  type CashRegisterOverview,
  type CloseCashRegisterInput,
  type OpenCashRegisterInput,
} from "@/lib/api/types";

export function getCashRegisterOverview() {
  return apiRequest<CashRegisterOverview>("/cash-register");
}

export function openCashRegister(payload: OpenCashRegisterInput = {}) {
  return apiRequest<CashRegisterClosure | CashRegisterOverview["currentSession"]>("/cash-register/open", {
    method: "POST",
    body: payload,
  });
}

export function closeCashRegister(sessionId: string, payload: CloseCashRegisterInput) {
  return apiRequest<CashRegisterClosure>(`/cash-register/${sessionId}/close`, {
    method: "POST",
    body: payload,
  });
}

export function getCashRegisterClosures(limit = 100) {
  return apiRequest<CashRegisterClosure[]>(`/cash-register/closures?limit=${limit}`);
}

export function getCashRegisterClosureDetail(id: string) {
  return apiRequest<CashRegisterClosure>(`/cash-register/closures/${id}`);
}
