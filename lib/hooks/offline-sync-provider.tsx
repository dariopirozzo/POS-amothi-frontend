"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getStoredAuthSession, subscribeToAuthSession } from "@/lib/auth/session";
import { useOfflineQueueStatus, useSyncOfflineSales } from "@/lib/hooks/use-offline-sync";

const OFFLINE_TOAST_ID = "amothi-offline-persistent";

export function OfflineSyncProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState("");
  const queue = useOfflineQueueStatus(userId);
  const sync = useSyncOfflineSales();
  const syncingRef = useRef(false);

  useEffect(() => {
    const update = () => setUserId(getStoredAuthSession()?.user.id ?? "");
    update();
    return subscribeToAuthSession(update);
  }, []);

  const run = useCallback(async () => {
    if (!userId || !navigator.onLine || syncingRef.current || !queue.data?.pendingCount) return;
    syncingRef.current = true;
    try { await sync.mutateAsync(); }
    finally { syncingRef.current = false; }
  }, [userId, queue.data?.pendingCount, sync]);

  useEffect(() => {
    const updateConnection = () => {
      if (!navigator.onLine) {
        toast.custom(() => <div role="status" className="max-w-sm rounded-2xl border border-amber-300 bg-amber-50 p-4 font-semibold text-amber-950 shadow-lg">
          Trabajando sin conexión. Las ventas realizadas se enviarán cuando vuelva internet
        </div>, {
          id: OFFLINE_TOAST_ID, duration: Infinity, position: "top-right", dismissible: false, closeButton: false,
        });
      } else {
        toast.dismiss(OFFLINE_TOAST_ID);
        void run();
      }
    };
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, [run]);

  useEffect(() => {
    const interval = window.setInterval(() => { void run(); }, 5_000);
    return () => window.clearInterval(interval);
  }, [run]);

  return <>{children}</>;
}
