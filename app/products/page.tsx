"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { ScanBarcode, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { ProductForm } from "@/components/products/product-form";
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
import { useCreateProduct, useDeleteProduct, useProducts, useUpdateProduct } from "@/lib/hooks/use-products";
import { type CreateProductInput, type Product } from "@/lib/api";
import { useUsbBarcodeScanner } from "@/lib/hooks/use-usb-barcode-scanner";
import { useStore } from "@/store/useStore";

type ScannerProductModalState =
  | { mode: "create"; barcode: string; product: null }
  | { mode: "edit"; barcode: string; product: Product };

function normalizeBarcode(value: string) {
  return value.trim().replace(/\s+/g, "");
}

function buildScannedProduct(barcode: string): CreateProductInput {
  return {
    name: "",
    barcode,
    price: 0,
    cost: 0,
    stock: 0,
    category: "general",
    supplier: "",
    minimumStock: 10,
  };
}

export default function ProductsPage() {
  const { data: products, isLoading, isError } = useProducts();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const pendingBarcodeScan = useStore((state) => state.pendingBarcodeScan);
  const queuePendingBarcodeScan = useStore((state) => state.queuePendingBarcodeScan);
  const clearPendingBarcodeScan = useStore((state) => state.clearPendingBarcodeScan);
  const announcedScanIdRef = useRef<string | null>(null);

  useUsbBarcodeScanner({
    onScan: (rawCode) => {
      const code = normalizeBarcode(rawCode);

      if (!code) {
        return;
      }

      queuePendingBarcodeScan(code);
      toast.message(`Código detectado: ${code}. Buscando producto...`);
    },
  });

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

  const scannedProduct = useMemo(() => {
    if (!pendingBarcodeScan || !products) {
      return null;
    }

    const scannedCode = normalizeBarcode(pendingBarcodeScan.code);

    return (
      products.find(
        (product) =>
          product.barcode && normalizeBarcode(product.barcode) === scannedCode,
      ) ?? null
    );
  }, [pendingBarcodeScan, products]);

  const scannerModal = useMemo<ScannerProductModalState | null>(() => {
    if (!pendingBarcodeScan || isLoading || !products) {
      return null;
    }

    const barcode = normalizeBarcode(pendingBarcodeScan.code);

    if (!barcode) {
      return null;
    }

    if (scannedProduct) {
      return {
        mode: "edit",
        barcode,
        product: scannedProduct,
      };
    }

    return {
      mode: "create",
      barcode,
      product: null,
    };
  }, [isLoading, pendingBarcodeScan, products, scannedProduct]);

  useEffect(() => {
    if (!pendingBarcodeScan) {
      announcedScanIdRef.current = null;
      return;
    }

    const scannedCode = normalizeBarcode(pendingBarcodeScan.code);

    if (!scannedCode) {
      clearPendingBarcodeScan(pendingBarcodeScan.id);
      return;
    }

    if (!scannerModal || announcedScanIdRef.current === pendingBarcodeScan.id) {
      return;
    }

    announcedScanIdRef.current = pendingBarcodeScan.id;

    if (scannerModal.mode === "edit") {
      toast.success(`Producto encontrado: ${scannerModal.product.name}. Abriendo edición.`);
    } else {
      toast.message(`No existe un producto con el código ${scannedCode}. Abriendo alta rápida.`);
    }
  }, [clearPendingBarcodeScan, pendingBarcodeScan, scannedProduct, scannerModal]);

  const closeScannerModal = () => {
    if (pendingBarcodeScan) {
      clearPendingBarcodeScan(pendingBarcodeScan.id);
    }
    announcedScanIdRef.current = null;
  };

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

      {scannerModal ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(28,39,39,0.34)] p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[calc(100vh-2rem)] w-full max-w-6xl overflow-y-auto rounded-[34px] border border-[var(--border)] bg-[rgba(248,251,248,0.98)] p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[rgba(0,191,165,0.12)] text-[var(--primary-strong)]">
                  <ScanBarcode className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                    Escaneo desde productos
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-[var(--foreground)]">
                    {scannerModal.mode === "edit" ? "Editar producto escaneado" : "Crear producto escaneado"}
                  </h2>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Código detectado: <span className="font-semibold text-[var(--foreground)]">{scannerModal.barcode}</span>
                  </p>
                </div>
              </div>

              <Button variant="outline" size="icon" onClick={closeScannerModal} aria-label="Cerrar modal de escaneo">
                <X className="h-4 w-4" />
              </Button>
            </div>

            <ProductForm
              key={`${scannerModal.mode}-${scannerModal.mode === "edit" ? scannerModal.product.id : scannerModal.barcode}`}
              mode={scannerModal.mode}
              initialValues={
                scannerModal.mode === "edit"
                  ? {
                      name: scannerModal.product.name,
                      barcode: scannerModal.product.barcode ?? "",
                      price: scannerModal.product.price,
                      cost: scannerModal.product.cost,
                      stock: scannerModal.product.stock,
                      category: scannerModal.product.category ?? "general",
                      supplier: scannerModal.product.supplier ?? "",
                      minimumStock: scannerModal.product.minimumStock,
                    }
                  : buildScannedProduct(scannerModal.barcode)
              }
              isLoading={createProduct.isPending || updateProduct.isPending}
              onSubmit={async (values) => {
                try {
                  if (scannerModal.mode === "edit") {
                    await updateProduct.mutateAsync({
                      id: scannerModal.product.id,
                      payload: values,
                    });
                    toast.success(`Producto actualizado: ${values.name}.`);
                  } else {
                    await createProduct.mutateAsync(values);
                    toast.success(`Producto creado para el código ${scannerModal.barcode}.`);
                  }

                  closeScannerModal();
                } catch (error) {
                  const message =
                    error instanceof Error
                      ? error.message
                      : scannerModal.mode === "edit"
                        ? "No se pudo actualizar el producto escaneado."
                        : "No se pudo crear el producto escaneado.";
                  toast.error(message);
                }
              }}
            />
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
