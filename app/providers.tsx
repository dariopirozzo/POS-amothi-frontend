"use client";

import { GlobalBarcodeScanner } from "@/components/layout/global-barcode-scanner";
import { Toaster } from "@/components/ui/toaster";
import { OfflineSyncProvider } from "@/lib/hooks/offline-sync-provider";
import { ProductCacheWarmupProvider } from "@/lib/hooks/product-cache-warmup-provider";
import { QueryProvider } from "@/lib/hooks/query-provider";
import { LiveUpdatesProvider } from "@/lib/hooks/live-updates-provider";
import { useEffect } from "react";
import { getStoredAuthSession, subscribeToAuthSession } from "@/lib/auth/session";
import { useStore } from "@/store/useStore";

function AccountIsolation({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const update = () => useStore.getState().switchAccount(getStoredAuthSession()?.user.id ?? null);
    update();
    return subscribeToAuthSession(update);
  }, []);
  return <>{children}</>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <AccountIsolation>
        <GlobalBarcodeScanner />
        <ProductCacheWarmupProvider>
          <OfflineSyncProvider>
            <LiveUpdatesProvider>{children}</LiveUpdatesProvider>
          </OfflineSyncProvider>
        </ProductCacheWarmupProvider>
      </AccountIsolation>
      <Toaster />
    </QueryProvider>
  );
}
