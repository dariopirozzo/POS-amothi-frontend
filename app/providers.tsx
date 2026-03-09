"use client";

import { QueryProvider } from "@/lib/hooks/query-provider";
import { LiveUpdatesProvider } from "@/lib/hooks/live-updates-provider";
import { Toaster } from "@/components/ui/toaster";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <LiveUpdatesProvider>{children}</LiveUpdatesProvider>
      <Toaster />
    </QueryProvider>
  );
}
