"use client";

import { LogOut, Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { NotificationsMenu } from "@/components/layout/notifications-menu";
import { Button } from "@/components/ui/button";
import type { AuthSession } from "@/lib/api/types";
import { clearStoredAuthSession, getStoredAuthSession, subscribeToAuthSession } from "@/lib/auth/session";
import { useCashRegisterOverview } from "@/lib/hooks/use-cash-register";
import { useOfflineQueueStatus } from "@/lib/hooks/use-offline-sync";
import { cn } from "@/lib/utils";
import { useStore } from "@/store/useStore";

type TopNavbarProps = {
  title: string;
  subtitle?: string;
};

export function TopNavbar({ title, subtitle }: TopNavbarProps) {
  const { setMobileSidebarOpen } = useStore();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const cashRegisterOverview = useCashRegisterOverview(Boolean(session));
  const offlineQueue = useOfflineQueueStatus();
  const router = useRouter();
  const isSyncingOfflineSales = !isOffline && (offlineQueue.data?.pendingCount ?? 0) > 0;

  const completeLogout = () => {
    clearStoredAuthSession();
    router.replace("/login");
  };

  useEffect(() => {
    const syncSession = () => {
      setSession(getStoredAuthSession());
    };

    syncSession();

    return subscribeToAuthSession(syncSession);
  }, []);

  useEffect(() => {
    const syncOnlineStatus = () => {
      setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);
    };

    syncOnlineStatus();
    window.addEventListener("online", syncOnlineStatus);
    window.addEventListener("offline", syncOnlineStatus);

    return () => {
      window.removeEventListener("online", syncOnlineStatus);
      window.removeEventListener("offline", syncOnlineStatus);
    };
  }, []);

  const initials = useMemo(() => {
    if (!session?.user.name) {
      return "AM";
    }

    return session.user.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((chunk) => chunk[0]?.toUpperCase())
      .join("");
  }, [session]);

  const handleLogout = () => {
    if (cashRegisterOverview.data?.currentSession) {
      toast.custom(
        (toastId) => (
          <div className="w-[min(92vw,420px)] rounded-[26px] border border-[var(--border)] bg-[rgba(248,251,248,0.98)] p-4 shadow-[0_24px_60px_-34px_rgba(28,39,39,0.46)] backdrop-blur-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[rgba(255,179,0,0.14)] text-[#8A5A00]">
                <LogOut className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  ¿Desea salir sin cerrar la caja?
                </p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Si sale ahora, la caja continuará abierta.
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.dismiss(toastId)}
              >
                Cancelar
              </Button>
              <Button
                variant="warning"
                size="sm"
                onClick={() => {
                  toast.dismiss(toastId);
                  completeLogout();
                }}
              >
                Salir
              </Button>
            </div>
          </div>
        ),
        {
          id: "open-cash-logout-warning",
          duration: Infinity,
          closeButton: false,
        },
      );
      return;
    }

    completeLogout();
  };

  return (
    <header className="sticky top-0 z-20 px-4 pt-4 lg:px-2 lg:pt-0">
      <div className="rounded-[30px] border border-[var(--border)] bg-white/95 p-4 shadow-[0_20px_40px_-34px_rgba(28,39,39,0.32)] backdrop-blur">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Abrir navegación"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold text-[var(--foreground)]">{title}</h1>
              {subtitle ? <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{subtitle}</p> : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
            {isSyncingOfflineSales ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-[rgba(0,191,165,0.35)] bg-[rgba(0,191,165,0.12)] px-3 py-1 text-xs font-medium text-[var(--primary-strong)]">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Sincronizando
              </span>
            ) : null}
            {isOffline ? (
              <span className="inline-flex items-center rounded-full border border-[rgba(255,179,0,0.35)] bg-[rgba(255,179,0,0.12)] px-3 py-1 text-xs font-medium text-[#7A5200]">
                Sin conexión
              </span>
            ) : null}
            <NotificationsMenu />

            {session ? (
              <div className="flex min-w-0 items-center gap-3 rounded-[24px] border border-[var(--border)] bg-white/82 px-3 py-2">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary-strong)] text-sm font-semibold text-white">
                  {initials}
                </div>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-sm font-semibold text-[var(--foreground)]">{session.user.name}</p>
                  <p className="truncate text-xs text-[var(--muted)]">{session.user.email}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn("shrink-0")}
                  onClick={handleLogout}
                >
                  <LogOut className="mr-1.5 h-3.5 w-3.5" />
                  Salir
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
