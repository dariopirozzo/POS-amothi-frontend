"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getStoredAuthSession } from "@/lib/auth/session";

export function LiveUpdatesProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      if (!getStoredAuthSession() || !navigator.onLine) return;
      for (const key of ["products", "sales", "cash-register", "analytics", "sale-jobs"]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    };
    const interval = window.setInterval(refresh, 5_000);
    return () => window.clearInterval(interval);
  }, [queryClient]);
  return <>{children}</>;
}
