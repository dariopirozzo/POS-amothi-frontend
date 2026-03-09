"use client";

import { useQuery } from "@tanstack/react-query";

import { getInventory, type InventoryItem } from "@/lib/api";

const FALLBACK_INVENTORY: InventoryItem[] = [
  {
    id: "1",
    product: "Sparkling Water 500ml",
    stock: 12,
    minimumStock: 20,
    supplier: "Fresh Drinks Co",
  },
  {
    id: "2",
    product: "Coffee Beans 1kg",
    stock: 34,
    minimumStock: 15,
    supplier: "Roasters SA",
  },
  {
    id: "3",
    product: "Chocolate Bar",
    stock: 7,
    minimumStock: 18,
    supplier: "Sweet Market",
  },
];

export function useInventory() {
  return useQuery<InventoryItem[]>({
    queryKey: ["inventory"],
    queryFn: async () => {
      try {
        return await getInventory();
      } catch {
        return FALLBACK_INVENTORY;
      }
    },
  });
}
