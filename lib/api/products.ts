import { apiRequest } from "@/lib/api/client";
import { type Product } from "@/lib/api/types";

export type CreateProductInput = Omit<Product, "id">;

export function getProducts(signal?: AbortSignal) {
  return apiRequest<Product[]>("/products", { signal });
}

export function createProduct(payload: CreateProductInput) {
  return apiRequest<Product>("/products", {
    method: "POST",
    body: payload,
  });
}

export function updateProduct(id: string, payload: Partial<CreateProductInput>) {
  return apiRequest<Product>(`/products/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteProduct(id: string) {
  return apiRequest<void>(`/products/${id}`, {
    method: "DELETE",
  });
}
