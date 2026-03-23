import { apiRequest } from "@/lib/api/client";
import { type Product } from "@/lib/api/types";

export type CreateProductInput = Omit<Product, "id" | "soldCount">;

type BackendProduct = {
  id?: string;
  _id?: string;
  name?: string;
  barcode?: string | null;
  price?: number;
  cost?: number;
  stock?: number;
  category?: string | null;
  supplier?: string | null;
  minimumStock?: number;
  soldCount?: number;
};

type ProductListResponse =
  | BackendProduct[]
  | {
      items?: BackendProduct[];
    };

function mapProduct(product: BackendProduct): Product {
  return {
    id: product.id ?? product._id ?? "",
    name: product.name ?? "",
    barcode: product.barcode ?? undefined,
    price: Number(product.price ?? 0),
    cost: Number(product.cost ?? 0),
    stock: Number(product.stock ?? 0),
    category: product.category ?? "general",
    supplier: product.supplier ?? "",
    minimumStock: Number(product.minimumStock ?? 0),
    soldCount: Number(product.soldCount ?? 0),
  };
}

function toBackendProductPayload(payload: CreateProductInput) {
  return {
    name: payload.name,
    barcode: payload.barcode?.trim() || undefined,
    category: payload.category || undefined,
    cost: payload.cost,
    price: payload.price,
    stock: payload.stock,
    supplier: payload.supplier?.trim() || undefined,
    minimumStock: payload.minimumStock ?? 0,
  };
}

export async function getProducts(signal?: AbortSignal) {
  const response = await apiRequest<ProductListResponse>("/products?limit=1000", {
    signal,
  });

  const items = Array.isArray(response) ? response : response.items ?? [];

  return items.map(mapProduct);
}

export async function createProduct(payload: CreateProductInput) {
  const response = await apiRequest<BackendProduct>("/products", {
    method: "POST",
    body: toBackendProductPayload(payload),
  });

  return mapProduct(response);
}

export async function updateProduct(id: string, payload: Partial<CreateProductInput>) {
  const response = await apiRequest<BackendProduct>(`/products/${id}`, {
    method: "PUT",
    body: {
      name: payload.name,
      barcode: payload.barcode?.trim() || undefined,
      category: payload.category,
      cost: payload.cost,
      price: payload.price,
      stock: payload.stock,
      supplier: payload.supplier?.trim() || undefined,
      minimumStock: payload.minimumStock,
    },
  });

  return mapProduct(response);
}

export function deleteProduct(id: string) {
  return apiRequest<void>(`/products/${id}`, {
    method: "DELETE",
  });
}
