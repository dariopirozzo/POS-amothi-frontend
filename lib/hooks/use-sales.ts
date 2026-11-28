"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deleteSale,
  getSaleDetail,
  getSales,
  issueSaleFiscalTicket,
  retrySaleBilling,
  type SaleDetail,
  type SaleSummary,
} from "@/lib/api";

export function useSales(limit = 100) {
  return useQuery<SaleSummary[]>({
    queryKey: ["sales", { limit }],
    queryFn: () => getSales(limit),
  });
}

export function useSaleDetail(id: string | null) {
  return useQuery<SaleDetail>({
    queryKey: ["sales", "detail", id],
    queryFn: () => getSaleDetail(id ?? ""),
    enabled: Boolean(id),
  });
}

export function useRetrySaleBilling() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (saleId: string) => retrySaleBilling(saleId),
    onSuccess: (sale) => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.setQueryData(["sales", "detail", sale.id], sale);
    },
  });
}

export function useDeleteSale() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (saleId: string) => deleteSale(saleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useIssueSaleFiscalTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (saleId: string) => issueSaleFiscalTicket(saleId),
    onSuccess: (sale) => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.setQueryData(["sales", "detail", sale.id], sale);
    },
  });
}
