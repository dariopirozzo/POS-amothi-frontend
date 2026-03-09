import { apiRequest } from "@/lib/api/client";
import { type InventoryItem } from "@/lib/api/types";

export function getInventory() {
  return apiRequest<InventoryItem[]>("/inventory");
}
