import { apiRequest } from "@/lib/api/client";
import { type CreateSaleInput, type SaleDetail, type SaleDetailItem, type SaleSummary } from "@/lib/api/types";

export type CreateSaleResponse = {
  sale: SaleDetail;
  items: SaleDetailItem[];
};

export type SaleJob = {
  id: string;
  clientReference: string;
  status: "pending" | "processing" | "confirmed" | "requires_review";
  capturedAt: string;
  createdAt: string;
  createdByUserId: string;
  attributionSource?: "authenticated" | "admin_recovery";
  receivedByUserId?: string | null;
  seller?: { name: string; email: string } | null;
  payload: CreateSaleInput;
  attempts: number;
  lastError: string | null;
  saleId: string | null;
  cashRegisterSessionId: string | null;
  flaggedAt: string | null;
  resolution: string | null;
};

export function enqueueSale(payload: CreateSaleInput & { clientReference: string; capturedAt: string }) {
  return apiRequest<SaleJob>("/sales/jobs", { method: "POST", body: payload, timeoutMs: 8000 });
}

export function recoverLegacySale(payload: CreateSaleInput & { sellerId: string; clientReference: string; capturedAt: string }) {
  return apiRequest<SaleJob>("/sales/jobs/recover-legacy", { method: "POST", body: payload, timeoutMs: 8000 });
}

export function getSaleJob(reference: string) {
  return apiRequest<SaleJob>(`/sales/jobs/${reference}`);
}

export function listSaleJobs(limit = 100, skip = 0, status = "") {
  return apiRequest<SaleJob[]>(`/sales/jobs?limit=${limit}&skip=${skip}${status ? `&status=${status}` : ""}`);
}

export function flagSaleJob(reference: string) {
  return apiRequest<SaleJob>(`/sales/jobs/${reference}/flag`, { method: "POST", body: {} });
}

export function retrySaleJob(reference: string, resolution: "retry" | "retry_on_current_cash") {
  return apiRequest<SaleJob>(`/sales/jobs/${reference}/retry`, { method: "POST", body: { resolution } });
}

export function reconcileSaleJob(reference: string) {
  return apiRequest<SaleJob>(`/sales/jobs/${reference}/reconcile`, { method: "POST", body: {} });
}

export function createSale(payload: CreateSaleInput) {
  return apiRequest<CreateSaleResponse>("/sales", {
    method: "POST",
    body: payload,
    timeoutMs: 8000,
  });
}

export function getSales(limit = 100) {
  return apiRequest<SaleSummary[]>(`/sales?limit=${limit}`);
}

export function getSaleDetail(id: string) {
  return apiRequest<SaleDetail>(`/sales/${id}`);
}

export function retrySaleBilling(id: string, confirmedNotIssued = false) {
  return apiRequest<SaleDetail>(`/sales/${id}/retry-billing`, {
    method: "POST",
    body: { confirmedNotIssued },
  });
}

export function issueSaleFiscalTicket(id: string) {
  return apiRequest<SaleDetail>(`/sales/${id}/issue-fiscal-ticket`, {
    method: "POST",
  });
}

export function deleteSale(id: string) {
  return apiRequest<void>(`/sales/${id}`, {
    method: "DELETE",
  });
}
