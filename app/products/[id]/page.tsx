"use client";

import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { ProductForm } from "@/components/products/product-form";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts, useUpdateProduct } from "@/lib/hooks/use-products";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params?.id ?? "";
  const { data: products, isLoading, isError } = useProducts();
  const updateProduct = useUpdateProduct();

  const product = products?.find((entry) => entry.id === productId);

  return (
    <AppShell title="Editar producto" subtitle="Actualizá datos del catálogo y sumá stock al inventario">
      {isLoading ? <Skeleton className="h-[640px]" /> : null}

      {!isLoading && product ? (
        <ProductForm
          mode="edit"
          initialValues={{
            name: product.name,
            barcode: product.barcode ?? "",
            price: product.price,
            cost: product.cost,
            stock: product.stock,
            category: product.category ?? "general",
            supplier: product.supplier ?? "",
            minimumStock: product.minimumStock,
          }}
          isLoading={updateProduct.isPending}
          onSubmit={async (values) => {
            try {
              await updateProduct.mutateAsync({
                id: product.id,
                payload: values,
              });
              toast.success("Producto actualizado");
              router.push("/products");
            } catch {
              toast.error("No se pudo actualizar el producto");
            }
          }}
        />
      ) : null}

      {!isLoading && !product ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--danger)]">
            No se encontró el producto que querés editar.
          </CardContent>
        </Card>
      ) : null}

      {isError ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--danger)]">
            No se pudieron cargar los productos desde la API.
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
