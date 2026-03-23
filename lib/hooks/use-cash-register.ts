"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  closeCashRegister,
  getCashRegisterClosureDetail,
  getCashRegisterClosures,
  getCashRegisterOverview,
  openCashRegister,
  type CashRegisterClosure,
  type CashRegisterOverview,
  type CloseCashRegisterInput,
  type OpenCashRegisterInput,
} from "@/lib/api";

export function useCashRegisterOverview(enabled = true) {
  return useQuery<CashRegisterOverview>({
    queryKey: ["cash-register", "overview"],
    queryFn: () => getCashRegisterOverview(),
    enabled,
  });
}

export function useCashRegisterClosures(limit = 100) {
  return useQuery<CashRegisterClosure[]>({
    queryKey: ["cash-register", "closures", { limit }],
    queryFn: () => getCashRegisterClosures(limit),
  });
}

export function useCashRegisterClosureDetail(id: string | null) {
  return useQuery<CashRegisterClosure>({
    queryKey: ["cash-register", "closure", id],
    queryFn: () => getCashRegisterClosureDetail(id ?? ""),
    enabled: Boolean(id),
  });
}

export function useOpenCashRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OpenCashRegisterInput = {}) => openCashRegister(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useCloseCashRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, payload }: { sessionId: string; payload: CloseCashRegisterInput }) =>
      closeCashRegister(sessionId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
    },
  });
}
