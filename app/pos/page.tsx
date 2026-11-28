"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { ProductSearch } from "@/components/pos/product-search";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/spinner";
import { ApiError, type InvoiceType, type PaymentAllocation, type PaymentMethod } from "@/lib/api";
import { useCashRegisterOverview, useOpenCashRegister } from "@/lib/hooks/use-cash-register";
import { createSaleReceiptPreview, downloadSaleReceiptPdf } from "@/lib/printing/sale-receipt";
import { useProducts } from "@/lib/hooks/use-products";
import { queueOfflineSale, updateQueuedSale } from "@/lib/offline/sales-queue";
import { enqueueSale, getSaleDetail, getSaleJob } from "@/lib/api/sales";
import { getStoredAuthSession } from "@/lib/auth/session";
import { useStore } from "@/store/useStore";

const MAX_SALE_UNITS = 100;

export default function PosPage() {
  const { data: products, isLoading } = useProducts();
  const queryClient = useQueryClient();
  const submittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cashRegisterOverview = useCashRegisterOverview();
  const openCashRegister = useOpenCashRegister();
  const { cart, addToCart, removeFromCart, updateQuantity, updatePrice, clearCart, cartTotal } =
    useStore();
  const openingCashPromiseRef = useRef<Promise<void> | null>(null);
  const previewCleanupRef = useRef<(() => void) | null>(null);
  const receiptIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<{ url: string; fileName: string } | null>(null);
  const cartUnits = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const productMap = useMemo(
    () => new Map((products ?? []).map((product) => [product.id, product])),
    [products],
  );

  const closeReceiptPreview = useCallback(() => {
    setReceiptPreview(null);
    previewCleanupRef.current?.();
    previewCleanupRef.current = null;
  }, []);

  useEffect(
    () => () => {
      previewCleanupRef.current?.();
      previewCleanupRef.current = null;
    },
    [],
  );

  const ensureCashRegisterOpen = useCallback(async () => {
    if (cashRegisterOverview.data?.currentSession) {
      return;
    }

    if (openingCashPromiseRef.current) {
      return openingCashPromiseRef.current;
    }

    openingCashPromiseRef.current = openCashRegister
      .mutateAsync({ openingCash: 0, trigger: "automatic" })
      .then(() => {
        toast.success("Caja abierta automáticamente para continuar con la venta.");
      })
      .catch(async (error) => {
        if (error instanceof ApiError && error.status === 409) {
          await cashRegisterOverview.refetch();
          return;
        }

        throw error;
      })
      .finally(() => {
        openingCashPromiseRef.current = null;
      });

    return openingCashPromiseRef.current;
  }, [cashRegisterOverview, openCashRegister]);

  const syncOrRejectCart = () => {
    if (cartUnits > MAX_SALE_UNITS) {
      toast.error(`La venta no puede superar ${MAX_SALE_UNITS} unidades en total.`);
      return false;
    }

    return true;
  };

  const handleAddProduct = async (productId: string) => {
    if (cartUnits >= MAX_SALE_UNITS) {
      toast.error(`Solo se permiten hasta ${MAX_SALE_UNITS} unidades por venta.`);
      return;
    }

    const latest = productMap.get(productId);

    if (!latest) {
      toast.error("El producto ya no está disponible.");
      return;
    }

    const cartItem = cart.find((item) => item.product.id === productId);
    const nextQuantity = (cartItem?.quantity ?? 0) + 1;
    const currentOtherUnits = cartUnits - (cartItem?.quantity ?? 0);
    const remainingUnits = Math.max(0, MAX_SALE_UNITS - currentOtherUnits);

    if (remainingUnits <= 0) {
      toast.error(`Solo se permiten hasta ${MAX_SALE_UNITS} unidades por venta.`);
      return;
    }

    if (nextQuantity > remainingUnits) {
      toast.error(
        `Solo se permiten hasta ${MAX_SALE_UNITS} unidades por venta.`,
      );
      return;
    }

    if (latest.stock < nextQuantity) toast.warning("La cantidad supera el stock registrado. El servidor la dejará para revisión si no hay stock suficiente.");

    if (navigator.onLine) {
      try { await ensureCashRegisterOpen(); }
      catch { toast.warning("No se pudo abrir la caja ahora. Podés preparar la operación; se validará al enviarla."); }
    }
    addToCart(latest);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    const latest = productMap.get(productId);

    if (!latest) {
      removeFromCart(productId);
      toast.error("El producto ya no existe. Lo saqué del carrito.");
      return;
    }

    const currentItem = cart.find((item) => item.product.id === productId);
    const currentQuantity = currentItem?.quantity ?? 0;
    const otherUnits = cartUnits - currentQuantity;
    const maxAllowedQuantity = Math.max(0, MAX_SALE_UNITS - otherUnits);
    const nextQuantity = Math.max(1, Math.min(quantity, maxAllowedQuantity));

    if (quantity > nextQuantity) {
      if (maxAllowedQuantity <= 0) {
        toast.error(`Solo se permiten hasta ${MAX_SALE_UNITS} unidades por venta.`);
        return;
      }

      if (nextQuantity < quantity) {
        toast.error(
          `Solo se permiten hasta ${MAX_SALE_UNITS} unidades por venta.`,
        );
      }
    }

    updateQuantity(productId, nextQuantity);
  };

  const handleUpdatePrice = (productId: string, nextPriceRaw: string) => {
    const normalized = nextPriceRaw.replace(/\s+/g, "").replace(/,/g, ".").trim();
    if (!normalized) {
      updatePrice(productId, 0);
      return;
    }

    const parsed =
      normalized.includes("*")
        ? normalized
            .split("*")
            .map((chunk) => Number.parseFloat(chunk))
            .reduce((acc, value) => acc * value, 1)
        : Number.parseFloat(normalized);

    if (!Number.isFinite(parsed)) {
      return;
    }

    updatePrice(productId, parsed);
  };

  const handleCheckout = async (payload: {
    invoiceType: InvoiceType;
    paymentMethod: PaymentMethod;
    paymentBreakdown?: PaymentAllocation[];
    discountPercentage?: number;
    printRequested?: boolean;
  }) => {
    if (submittingRef.current) return;
    if (!cart.length) {
      toast.error("Agregá productos al carrito");
      return;
    }

    if (!syncOrRejectCart()) {
      return;
    }

    if (cartUnits > MAX_SALE_UNITS) {
      toast.error(`La venta no puede superar ${MAX_SALE_UNITS} unidades en total.`);
      return;
    }

    const clientReference =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `sale-${Date.now()}`;
    const salePayload = {
      clientReference,
      invoiceType: payload.invoiceType,
      paymentMethod: payload.paymentMethod,
      paymentBreakdown: payload.paymentBreakdown,
      discountPercentage: payload.discountPercentage,
      printRequested: payload.printRequested,
      items: cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        price: item.price,
      })),
    } as const;

    submittingRef.current = true;
    setIsSubmitting(true);
    let persisted = false;
    try {
      const session = getStoredAuthSession();
      if (!session) throw new Error("Iniciá sesión para registrar la operación");
      const queued = await queueOfflineSale({
        userId: session.user.id, businessId: session.user.businessId, payload: salePayload,
      });
      persisted = true;
      clearCart();
      if (!navigator.onLine) {
        await updateQueuedSale(queued.id, session.user.id, { readyToSend: true });
        await queryClient.invalidateQueries({ queryKey: ["offline-sales-queue"] });
        toast.warning("Operación guardada en este dispositivo. Se enviará al volver la conexión; todavía no es una venta confirmada.");
        return;
      }
      try { await ensureCashRegisterOpen(); }
      finally {
        await updateQueuedSale(queued.id, session.user.id, { readyToSend: true });
        await queryClient.invalidateQueries({ queryKey: ["offline-sales-queue"] });
      }
      let job = await enqueueSale({ ...salePayload, capturedAt: queued.capturedAt });
      if (job.status !== "confirmed" && job.status !== "requires_review") {
        for (let attempt = 0; attempt < 12; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 500));
          job = await getSaleJob(queued.id);
          if (job.status === "confirmed" || job.status === "requires_review") break;
        }
      }
      if (job.status === "confirmed" && job.saleId) {
        const sale = await getSaleDetail(job.saleId);
        try {
          const preview = await createSaleReceiptPreview(sale);
          previewCleanupRef.current?.();
          previewCleanupRef.current = preview.cleanup ?? null;
          setReceiptPreview({ url: preview.url, fileName: preview.fileName });
        } catch {
          await downloadSaleReceiptPdf(sale);
        }
        toast.success("Venta confirmada por el servidor.");
      } else if (job.status === "requires_review") {
        toast.error(`La operación requiere revisión administrativa: ${job.lastError ?? "error no especificado"}`);
      } else {
        toast.info("Operación recibida por el servidor. Su confirmación sigue pendiente; no imprimas un comprobante de venta todavía.");
      }
    } catch (error) {
      if (persisted) {
        toast.warning(`Operación conservada en este dispositivo. Se reintentará sin duplicarla. ${error instanceof Error ? error.message : ""}`);
      } else {
        toast.error(`No se pudo guardar la operación localmente; el carrito sigue intacto. ${error instanceof Error ? error.message : ""}`);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Nueva venta"
      subtitle="Escaneá productos, elegí el medio de pago y completá la operación"
      headerVariant="sale"
      headerBadge={`${cartUnits} ${cartUnits === 1 ? "unidad" : "unidades"}`}
      headerBadgeTooltip="Cantidad total de unidades agregadas a la venta actual, sumando las cantidades de todos los productos."
    >
      {isLoading ? (
        <Card><LoadingState label="Preparando el punto de venta..." /></Card>
      ) : (
        <ProductSearch
          products={products ?? []}
          cart={cart}
          total={cartTotal()}
          cartUnits={cartUnits}
          isCatalogLoading={isLoading}
          isSubmitting={isSubmitting}
          onAddProduct={(product) => handleAddProduct(product.id)}
          onUpdateQuantity={handleUpdateQuantity}
          onUpdatePrice={handleUpdatePrice}
          onRemove={removeFromCart}
          onClearCart={clearCart}
          onCheckout={handleCheckout}
        />
      )}

      {receiptPreview ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102724]/65 p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_36px_90px_-32px_rgba(16,39,36,0.55)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Vista previa de ticket</p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    try {
                      receiptIframeRef.current?.contentWindow?.focus();
                      receiptIframeRef.current?.contentWindow?.print();
                    } catch {
                      window.open(receiptPreview.url, "_blank", "noopener,noreferrer");
                    }
                  }}
                >
                  Imprimir
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const link = document.createElement("a");
                    link.href = receiptPreview.url;
                    link.download = receiptPreview.fileName;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                  }}
                >
                  Descargar
                </Button>
                <Button type="button" onClick={closeReceiptPreview}>Cerrar</Button>
              </div>
            </div>
            <iframe
              ref={receiptIframeRef}
              title="Vista previa del ticket"
              src={receiptPreview.url}
              className="h-full w-full border-0"
            />
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
