"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  closeCashRegister,
  getCashStatus,
  openCashRegister,
  type CashStatus,
} from "@/lib/api";

const FALLBACK_CASH_STATUS: CashStatus = {
  expectedCash: 1320,
  actualCash: 1270,
  difference: -50,
  isOpen: true,
};

export function useCashStatus() {
  return useQuery<CashStatus>({
    queryKey: ["cash-register"],
    queryFn: async () => {
      try {
        return await getCashStatus();
      } catch {
        return FALLBACK_CASH_STATUS;
      }
    },
  });
}

export function useOpenCashRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => openCashRegister(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
    },
  });
}

export function useCloseCashRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (actualCash: number) => closeCashRegister(actualCash),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
    },
  });
}
