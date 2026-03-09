"use client";

import { toast } from "sonner";

import { CartPanel } from "@/components/pos/cart-panel";
import { ProductSearch } from "@/components/pos/product-search";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts } from "@/lib/hooks/use-products";
import { useCreateSale } from "@/lib/hooks/use-sales";
import { useStore } from "@/store/useStore";

export default function PosPage() {
  const { data: products, isLoading } = useProducts();
  const createSale = useCreateSale();
  const {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartTotal,
    cartCount,
  } = useStore();

  const handleCheckout = async (
    paymentMethod: "cash" | "transfer" | "card" | "mercadopago",
  ) => {
    if (!cart.length) {
      toast.error("Add products to the cart");
      return;
    }

    const payload = {
      paymentMethod,
      items: cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        price: item.price,
      })),
      total: cartTotal(),
    };

    try {
      await createSale.mutateAsync(payload);
      clearCart();
      toast.success("Sale registered successfully");
    } catch {
      toast.error("Could not register sale. Check API connection.");
    }
  };

  return (
    <AppShell title="Point of Sale" subtitle={`Current cart items: ${cartCount()}`}>
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-[620px]" />
          <Skeleton className="h-[620px]" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <ProductSearch products={products ?? []} onAddProduct={addToCart} />
          <CartPanel
            items={cart}
            total={cartTotal()}
            onUpdateQuantity={updateQuantity}
            onRemove={removeFromCart}
            onCheckout={handleCheckout}
          />
        </div>
      )}

      {createSale.isPending ? (
        <Card className="mt-4">
          <CardContent className="p-4 text-sm text-slate-600">Processing payment...</CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
