"use client";

import { useQuery } from "@tanstack/react-query";

import { getProfitMargins, getSalesByDay, getSalesByProduct } from "@/lib/api";

export function useSalesByProduct() {
  return useQuery({
    queryKey: ["reports", "sales-by-product"],
    queryFn: async () => {
      try {
        return await getSalesByProduct();
      } catch {
        return [
          { product: "Sparkling Water", amount: 940 },
          { product: "Chocolate Bar", amount: 830 },
          { product: "Coffee Beans", amount: 760 },
        ];
      }
    },
  });
}

export function useSalesByDay() {
  return useQuery({
    queryKey: ["reports", "sales-by-day"],
    queryFn: async () => {
      try {
        return await getSalesByDay();
      } catch {
        return [
          { day: "Mon", amount: 320 },
          { day: "Tue", amount: 480 },
          { day: "Wed", amount: 410 },
          { day: "Thu", amount: 560 },
          { day: "Fri", amount: 700 },
          { day: "Sat", amount: 920 },
          { day: "Sun", amount: 430 },
        ];
      }
    },
  });
}

export function useProfitMargins() {
  return useQuery({
    queryKey: ["reports", "profit-margins"],
    queryFn: async () => {
      try {
        return await getProfitMargins();
      } catch {
        return [
          { product: "Coffee Beans", amount: 41 },
          { product: "Sparkling Water", amount: 32 },
          { product: "Oat Milk", amount: 28 },
        ];
      }
    },
  });
}
