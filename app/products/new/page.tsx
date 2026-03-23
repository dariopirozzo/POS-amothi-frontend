"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { ProductForm } from "@/components/products/product-form";
import { useCreateProduct } from "@/lib/hooks/use-products";

export default function NewProductPage() {
  const createProduct = useCreateProduct();
  const router = useRouter();

  return (
    <AppShell title="Nuevo producto" subtitle="Agregá un artículo al catálogo y dejalo disponible en POS">
      <ProductForm
        isLoading={createProduct.isPending}
        onSubmit={async (values) => {
          try {
            await createProduct.mutateAsync(values);
            toast.success("Producto creado");
            router.push("/products");
          } catch {
            toast.error("No se pudo crear el producto");
          }
        }}
      />
    </AppShell>
  );
}
