"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

type CartItem = {
  product: {
    id: string;
    name: string;
  };
  quantity: number;
  price: number;
};

type CartPanelProps = {
  items: CartItem[];
  total: number;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  onCheckout: (
    method: "cash" | "transfer" | "card" | "mercadopago",
  ) => Promise<void>;
};

export function CartPanel({
  items,
  total,
  onUpdateQuantity,
  onRemove,
  onCheckout,
}: CartPanelProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Cart</CardTitle>
      </CardHeader>
      <CardContent className="flex h-[calc(100%-72px)] flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto">
          {items.map((item) => (
            <div
              key={item.product.id}
              className="rounded-lg border border-slate-200 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.product.name}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Unit {formatCurrency(item.price)}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => onRemove(item.product.id)}
                  aria-label={`Remove ${item.product.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex w-24 items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(event) =>
                      onUpdateQuantity(item.product.id, Number(event.target.value) || 1)
                    }
                  />
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            </div>
          ))}

          {items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              Cart is empty
            </div>
          ) : null}
        </div>

        <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between text-base font-semibold text-slate-900">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              className="w-full"
              variant="success"
              disabled={items.length === 0}
              onClick={() => onCheckout("cash")}
            >
              Cash
            </Button>
            <Button
              className="w-full"
              variant="secondary"
              disabled={items.length === 0}
              onClick={() => onCheckout("transfer")}
            >
              Transfer
            </Button>
            <Button
              className="w-full"
              variant="secondary"
              disabled={items.length === 0}
              onClick={() => onCheckout("card")}
            >
              Card
            </Button>
            <Button
              className="w-full"
              variant="warning"
              disabled={items.length === 0}
              onClick={() => onCheckout("mercadopago")}
            >
              MercadoPago
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
