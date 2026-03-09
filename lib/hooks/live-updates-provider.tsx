"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getApiBaseUrl,
  type AnalyticsResponse,
  type InventoryItem,
  type LiveEvent,
  type Product,
} from "@/lib/api";

function getWebSocketUrl() {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL;
  }

  const apiUrl = getApiBaseUrl();
  const isLocalMockApi = apiUrl.startsWith("/api");

  if (isLocalMockApi) {
    return null;
  }

  const wsBase = apiUrl.replace(/^http/, "ws");

  return `${wsBase}/ws`;
}

export function LiveUpdatesProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const reconnectRef = useRef<number | null>(null);

  useEffect(() => {
    const webSocketUrl = getWebSocketUrl();

    if (!webSocketUrl) {
      return;
    }

    let closedManually = false;
    let socket: WebSocket | null = null;

    const applyStockUpdate = (productId: string, stock: number) => {
      queryClient.setQueryData<Product[]>(["products"], (previous) => {
        if (!previous) {
          return previous;
        }

        return previous.map((product) =>
          product.id === productId ? { ...product, stock } : product,
        );
      });

      queryClient.setQueryData<InventoryItem[]>(["inventory"], (previous) => {
        if (!previous) {
          return previous;
        }

        return previous.map((entry) =>
          entry.id === productId ? { ...entry, stock } : entry,
        );
      });
    };

    const applySaleUpdate = (amount: number) => {
      queryClient.setQueryData<AnalyticsResponse>(["analytics", "dashboard"], (previous) => {
        if (!previous) {
          return previous;
        }

        return {
          ...previous,
          metrics: {
            ...previous.metrics,
            todaySales: previous.metrics.todaySales + amount,
            monthSales: previous.metrics.monthSales + amount,
          },
        };
      });
    };

    const connect = () => {
      socket = new WebSocket(webSocketUrl);

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as LiveEvent;

          if (message.type === "sale.created") {
            applySaleUpdate(message.payload.amount);
            queryClient.invalidateQueries({ queryKey: ["reports"] });
            return;
          }

          if (message.type === "stock.updated") {
            applyStockUpdate(message.payload.productId, message.payload.stock);
            return;
          }
        } catch {
          // Ignore malformed realtime payloads.
        }
      };

      socket.onerror = () => {
        socket?.close();
      };

      socket.onclose = () => {
        if (closedManually) {
          return;
        }

        if (reconnectRef.current) {
          window.clearTimeout(reconnectRef.current);
        }

        reconnectRef.current = window.setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      closedManually = true;

      if (reconnectRef.current) {
        window.clearTimeout(reconnectRef.current);
      }

      socket?.close();
    };
  }, [queryClient]);

  return <>{children}</>;
}
