"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { ProductTable } from "@/components/products/product-table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteProduct, useProducts } from "@/lib/hooks/use-products";

export default function ProductsPage() {
  const { data: products, isLoading, isError } = useProducts();
  const deleteProduct = useDeleteProduct();

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct.mutateAsync(id);
      toast.success("Producto eliminado");
    } catch {
      toast.error("No se pudo eliminar el producto");
    }
  };

  const lowStockProducts =
    products?.filter((product) => product.stock < (product.minimumStock ?? 0)) ?? [];

  const categoryLabel = (category?: string) => {
    switch (category) {
      case "beverages":
        return "Bebidas";
      case "snacks":
        return "Snacks";
      case "cleaning":
        return "Limpieza";
      case "services":
        return "Servicios";
      default:
        return "General";
    }
  };

  return (
    <AppShell title="Productos" subtitle="Catálogo y control de stock en una sola lista">
      <div className="space-y-4">
        <Card className="overflow-hidden">
          <CardHeader className="relative pb-4">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#455A64_0%,#00BFA5_50%,#FFB300_100%)]" />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardDescription>Atención</CardDescription>
                <CardTitle className="text-3xl">Qué necesita atención</CardTitle>
                <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
                  Los productos con stock bajo aparecen acá para que la reposición ocurra antes de
                  que falten en caja.
                </p>
              </div>
              <Button asChild>
                <Link href="/products/new">Agregar producto</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-28" />
                ))}
              </div>
            ) : lowStockProducts.length ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {lowStockProducts.map((product) => (
                  <div
                    key={product.id}
                    className="rounded-[24px] border border-[rgba(255,179,0,0.25)] bg-[rgba(255,179,0,0.08)] p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[rgba(255,179,0,0.18)] text-[#7A5200]">
                        <TriangleAlert className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-[var(--foreground)]">
                          {product.name}
                        </p>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          Stock {product.stock} de mínimo {product.minimumStock}
                        </p>
                        <p className="mt-2 text-xs text-[var(--muted)]">
                          {product.supplier || categoryLabel(product.category) || "Ítem manual"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[24px] border border-[var(--border)] bg-white/80 p-4 text-sm text-[var(--muted)]">
                No hay alertas de stock bajo en este momento.
              </div>
            )}
          </CardContent>
        </Card>

        {isLoading ? <Skeleton className="h-[520px]" /> : null}

        {products ? <ProductTable products={products} onDelete={handleDelete} /> : null}

        {isError ? (
          <Card>
            <CardContent className="p-4 text-sm text-[var(--danger)]">
              Error al cargar productos desde la API.
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AppShell>
  );
}
