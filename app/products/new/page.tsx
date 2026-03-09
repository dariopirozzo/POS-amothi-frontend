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
    <AppShell title="Create Product" subtitle="Add new item to catalog">
      <ProductForm
        isLoading={createProduct.isPending}
        onSubmit={async (values) => {
          try {
            await createProduct.mutateAsync(values);
            toast.success("Product created");
            router.push("/products");
          } catch {
            toast.error("Could not create product");
          }
        }}
      />
    </AppShell>
  );
}
