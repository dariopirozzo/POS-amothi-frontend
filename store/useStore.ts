"use client";

import { create } from "zustand";

import type { Product } from "@/lib/api";

type CartItem = {
  product: Product;
  quantity: number;
  price: number;
};

type AppState = {
  cart: CartItem[];
  mobileSidebarOpen: boolean;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: () => number;
  cartCount: () => number;
  setMobileSidebarOpen: (open: boolean) => void;
};

export const useStore = create<AppState>((set, get) => ({
  cart: [],
  mobileSidebarOpen: false,

  addToCart: (product) => {
    set((state) => {
      const existing = state.cart.find((item) => item.product.id === product.id);
      if (existing) {
        return {
          cart: state.cart.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          ),
        };
      }

      return {
        cart: [...state.cart, { product, quantity: 1, price: product.price }],
      };
    });
  },

  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter((item) => item.product.id !== productId),
    }));
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }

    set((state) => ({
      cart: state.cart.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item,
      ),
    }));
  },

  clearCart: () => set({ cart: [] }),

  cartTotal: () =>
    get().cart.reduce((acc, item) => acc + item.price * item.quantity, 0),

  cartCount: () => get().cart.reduce((acc, item) => acc + item.quantity, 0),

  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
}));
