"use client";

import { GlobalBarcodeScanner } from "@/components/layout/global-barcode-scanner";
import { Toaster } from "@/components/ui/toaster";
import { QueryProvider } from "@/lib/hooks/query-provider";
import { LiveUpdatesProvider } from "@/lib/hooks/live-updates-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <GlobalBarcodeScanner />
      <LiveUpdatesProvider>{children}</LiveUpdatesProvider>
      <Toaster />
    </QueryProvider>
  );
}
