"use client";

import Link from "next/link";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { ProductTable } from "@/components/products/product-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteProduct, useProducts } from "@/lib/hooks/use-products";

export default function ProductsPage() {
  const { data: products, isLoading, isError } = useProducts();
  const deleteProduct = useDeleteProduct();

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct.mutateAsync(id);
      toast.success("Product deleted");
    } catch {
      toast.error("Could not delete product");
    }
  };

  return (
    <AppShell title="Products" subtitle="Manage your catalog and pricing">
      <div className="mb-4 flex justify-end">
        <Button asChild>
          <Link href="/products/new">Add product</Link>
        </Button>
      </div>

      {isLoading ? <Skeleton className="h-80" /> : null}

      {products ? <ProductTable products={products} onDelete={handleDelete} /> : null}

      {isError ? (
        <Card>
          <CardContent className="p-4 text-sm text-red-600">
            Error loading products from API.
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
