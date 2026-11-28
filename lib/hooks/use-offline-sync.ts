"use client";

import { useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { enqueueSale, getSaleJob } from "@/lib/api/sales";
import { getStoredAuthSession } from "@/lib/auth/session";
import { getQueuedSales, removeQueuedSale, updateQueuedSale } from "@/lib/offline/sales-queue";

export type SyncProgress = { owner: string; active: boolean; total: number; confirmed: number; pending: number; errors: number };
let snapshot: SyncProgress = { owner: "", active: false, total: 0, confirmed: 0, pending: 0, errors: 0 };
const listeners = new Set<() => void>();
function setProgress(next: SyncProgress) { snapshot = next; listeners.forEach(listener => listener()); }
export function useOfflineSyncProgress() {
  return useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => snapshot, () => snapshot);
}

export function useOfflineQueueStatus(userId?: string) {
  const owner = userId ?? getStoredAuthSession()?.user.id ?? "";
  return useQuery({
    queryKey: ["offline-sales-queue", owner],
    queryFn: async () => {
      const items = await getQueuedSales(owner);
      return { pendingCount: items.filter(entry => entry.serverStatus !== "confirmed" && entry.serverStatus !== "requires_review").length,
        errorCount: items.filter(entry => entry.serverStatus === "requires_review").length, items,
        online: typeof navigator !== "undefined" ? navigator.onLine : true };
    },
    refetchInterval: 3000,
  });
}

export function useSyncOfflineSales() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const owner = getStoredAuthSession()?.user.id;
      if (!owner) return { pushed: 0, failed: 0, pending: 0, total: 0 };
      const perform = async () => {
        const items = (await getQueuedSales(owner)).filter(item =>
          item.serverStatus !== "confirmed" && item.serverStatus !== "requires_review" &&
          (item.readyToSend || Date.now() - new Date(item.capturedAt).getTime() > 30_000));
        const result = { pushed: 0, failed: 0, pending: items.length, total: items.length };
        setProgress({ owner, active: true, total: items.length, confirmed: 0, pending: items.length, errors: 0 });
        try {
          for (const item of items) {
            if (getStoredAuthSession()?.user.id !== owner || !navigator.onLine) break;
            try {
              const job = item.acceptedAt
                ? await getSaleJob(item.id)
                : await enqueueSale({ ...item.payload, clientReference: item.id, capturedAt: item.capturedAt });
              await updateQueuedSale(item.id, owner, {
                acceptedAt: item.acceptedAt ?? new Date().toISOString(), serverStatus: job.status,
                syncAttempts: item.syncAttempts + 1, lastError: job.lastError,
              });
              if (job.status === "confirmed") {
                await removeQueuedSale(item.id, owner);
                result.pushed++; result.pending--;
              } else if (job.status === "requires_review") {
                result.failed++; result.pending--;
              }
            } catch (error) {
              await updateQueuedSale(item.id, owner, {
                syncAttempts: item.syncAttempts + 1,
                lastError: error instanceof Error ? error.message : "Error de red",
              });
              // A request failure does not prove that the backend rejected the job.
              // Keep it pending until a verified job status is returned.
            }
            setProgress({ owner, active: true, total: result.total, confirmed: result.pushed,
              pending: result.pending, errors: result.failed });
          }
          return result;
        } finally {
          setProgress({ owner, active: false, total: result.total, confirmed: result.pushed,
            pending: result.pending, errors: result.failed });
        }
      };
      if (navigator.locks) {
        return navigator.locks.request(`amothi-sync-${owner}`, perform);
      }
      return perform();
    },
    onSuccess: () => {
      for (const key of ["offline-sales-queue", "products", "analytics", "cash-register", "sales", "notifications", "customers"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
