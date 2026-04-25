"use client";

import { useCallback, useMemo, useRef } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { ProductSearch } from "@/components/pos/product-search";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, type InvoiceType, type PaymentAllocation, type PaymentMethod } from "@/lib/api";
import { useCashRegisterOverview, useOpenCashRegister } from "@/lib/hooks/use-cash-register";
import { deliverSaleReceipt, prepareSaleReceiptPrintWindow } from "@/lib/printing/sale-receipt";
import { useProducts } from "@/lib/hooks/use-products";
import { useCreateSale } from "@/lib/hooks/use-sales";
import { useStore } from "@/store/useStore";

export default function PosPage() {
  const { data: products, isLoading } = useProducts();
  const createSale = useCreateSale();
  const cashRegisterOverview = useCashRegisterOverview();
  const openCashRegister = useOpenCashRegister();
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal } = useStore();
  const openingCashPromiseRef = useRef<Promise<void> | null>(null);
  const productMap = useMemo(
    () => new Map((products ?? []).map((product) => [product.id, product])),
    [products],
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
    for (const item of cart) {
      const latest = productMap.get(item.product.id);

      if (!latest) {
        removeFromCart(item.product.id);
        toast.error(`El producto ${item.product.name} ya no existe. Lo saqué del carrito.`);
        return false;
      }

      if (latest.stock <= 0) {
        removeFromCart(item.product.id);
        toast.error(`${latest.name} no tiene stock disponible. Lo saqué del carrito.`);
        return false;
      }

      if (item.quantity > latest.stock) {
        updateQuantity(item.product.id, latest.stock);
        toast.error(
          `${latest.name} solo tiene ${latest.stock} unidades disponibles. Ajusté la cantidad en el carrito.`,
        );
        return false;
      }
    }

    return true;
  };

  const handleAddProduct = async (productId: string) => {
    const latest = productMap.get(productId);

    if (!latest) {
      toast.error("El producto ya no está disponible.");
      return;
    }

    const cartItem = cart.find((item) => item.product.id === productId);
    const nextQuantity = (cartItem?.quantity ?? 0) + 1;

    if (latest.stock < nextQuantity) {
      toast.error(
        latest.stock > 0
          ? `${latest.name} solo tiene ${latest.stock} unidades disponibles.`
          : `${latest.name} no tiene stock disponible.`,
      );
      return;
    }

    await ensureCashRegisterOpen();
    addToCart(latest);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    const latest = productMap.get(productId);

    if (!latest) {
      removeFromCart(productId);
      toast.error("El producto ya no existe. Lo saqué del carrito.");
      return;
    }

    if (latest.stock <= 0) {
      removeFromCart(productId);
      toast.error(`${latest.name} se quedó sin stock. Lo saqué del carrito.`);
      return;
    }

    const nextQuantity = Math.max(1, Math.min(quantity, latest.stock));

    if (nextQuantity !== quantity) {
      toast.error(`${latest.name} solo tiene ${latest.stock} unidades disponibles.`);
    }

    updateQuantity(productId, nextQuantity);
  };

  const handleCheckout = async (payload: {
    invoiceType: InvoiceType;
    paymentMethod: PaymentMethod;
    paymentBreakdown?: PaymentAllocation[];
    discountPercentage?: number;
    printRequested?: boolean;
  }) => {
    if (!cart.length) {
      toast.error("Agregá productos al carrito");
      return;
    }

    if (!syncOrRejectCart()) {
      return;
    }

    const printWindow = payload.printRequested ? prepareSaleReceiptPrintWindow() : null;

    try {
      await ensureCashRegisterOpen();

      const result = await createSale.mutateAsync({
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
      });

      const delivery = await deliverSaleReceipt(result.sale, { printWindow });
      clearCart();

      if (result.sale.invoiceType === "fiscal_ticket" && result.sale.billingStatus === "pending") {
        toast.warning(
          `${
            result.sale.billingError ?? "Falló la conexión con ARCA. La venta quedó pendiente de facturación."
          } ${delivery.mode === "pdf" ? "Se descargó el PDF del ticket consumidor final." : "Se imprimió el ticket consumidor final."}`,
        );
      } else if (delivery.mode === "pdf") {
        toast.success("Venta registrada. Se descargó el PDF del ticket.");
      } else {
        toast.success("Venta registrada. Se abrió la impresión del ticket.");
      }
    } catch (error) {
      if (printWindow && !printWindow.closed) {
        printWindow.close();
      }

      const message = error instanceof Error ? error.message : "No se pudo registrar la venta";
      toast.error(message);
    }
  };

  return (
    <AppShell title="POS" subtitle="Un flujo de caja para escanear, facturar y cobrar">
      {isLoading ? (
        <Skeleton className="h-[760px]" />
      ) : (
        <ProductSearch
          products={products ?? []}
          cart={cart}
          total={cartTotal()}
          isSubmitting={createSale.isPending}
          onAddProduct={(product) => handleAddProduct(product.id)}
          onUpdateQuantity={handleUpdateQuantity}
          onRemove={removeFromCart}
          onClearCart={clearCart}
          onCheckout={handleCheckout}
        />
      )}
    </AppShell>
  );
}
