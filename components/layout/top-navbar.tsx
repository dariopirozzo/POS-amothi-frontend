"use client";

import { LogOut, Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { NotificationsMenu } from "@/components/layout/notifications-menu";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import type { AuthSession } from "@/lib/api/types";
import { clearStoredAuthSession, getStoredAuthSession, subscribeToAuthSession } from "@/lib/auth/session";
import { useCashRegisterOverview } from "@/lib/hooks/use-cash-register";
import { useOfflineQueueStatus, useOfflineSyncProgress } from "@/lib/hooks/use-offline-sync";
import { cn } from "@/lib/utils";
import { useStore } from "@/store/useStore";
import { getPendingQueuedSalesCount } from "@/lib/offline/sales-queue";

export type AppHeaderVariant =
  | "default"
  | "sale"
  | "products"
  | "customers"
  | "sales"
  | "cash"
  | "settings";

type TopNavbarProps = {
  title: string;
  subtitle?: string;
  variant?: AppHeaderVariant;
  badge?: string;
  badgeTooltip?: string;
};

const HEADER_BACKGROUNDS: Record<Exclude<AppHeaderVariant, "default">, string> = {
  sale: "bg-[linear-gradient(120deg,#126f64_0%,#218f81_62%,#4db5a7_100%)]",
  products: "bg-[linear-gradient(120deg,#126f64_0%,#218f81_62%,#4db5a7_100%)]",
  customers: "bg-[linear-gradient(120deg,#126f64_0%,#218f81_62%,#4db5a7_100%)]",
  sales: "bg-[linear-gradient(120deg,#126f64_0%,#218f81_62%,#4db5a7_100%)]",
  cash: "bg-[linear-gradient(120deg,#126f64_0%,#218f81_62%,#4db5a7_100%)]",
  settings: "bg-[linear-gradient(120deg,#126f64_0%,#218f81_62%,#4db5a7_100%)]",
};

const HEADER_BADGES: Record<Exclude<AppHeaderVariant, "default">, string> = {
  sale: "border-[#ffd18a] bg-[#f5a623] text-[#4d2b00]",
  products: "border-[#f5d89a] bg-[#f6c85f] text-[#4b3400]",
  customers: "border-[#bfe8ff] bg-[#dff4ff] text-[#174e76]",
  sales: "border-[#ffd4b9] bg-[#fff0e6] text-[#743416]",
  cash: "border-[#bdebd9] bg-[#dff7ee] text-[#174f3e]",
  settings: "border-[#dce3ee] bg-[#f2f5fa] text-[#3f4b63]",
};

export function TopNavbar({ title, subtitle, variant = "default", badge, badgeTooltip }: TopNavbarProps) {
  const { setMobileSidebarOpen } = useStore();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const cashRegisterOverview = useCashRegisterOverview(Boolean(session));
  const offlineQueue = useOfflineQueueStatus();
  const syncProgress = useOfflineSyncProgress();
  const visibleProgress = syncProgress.owner === session?.user.id ? syncProgress : { owner: "", active: false, total: 0, confirmed: 0, pending: 0, errors: 0 };
  const router = useRouter();
  const isColorHeader = variant !== "default";

  const completeLogout = async () => {
    const pending = session?.user.id ? await getPendingQueuedSalesCount(session.user.id).catch(() => 0) : 0;
    clearStoredAuthSession();
    router.replace("/login");
    if (pending > 0) toast.info(`${pending} operación(es) siguen guardadas en este dispositivo. Volvé a ingresar con esta misma cuenta para enviarlas.`);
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
                  void completeLogout();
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

    void completeLogout();
  };

  return (
    <header className="sticky top-0 z-20 px-4 pt-4 lg:px-1 lg:pt-0">
      <div
        className={cn(
          "relative overflow-hidden rounded-3xl p-4 shadow-[var(--shadow-lg)] backdrop-blur-xl md:px-5",
          isColorHeader
            ? cn("border border-white/20 ring-1 ring-white/15", HEADER_BACKGROUNDS[variant])
            : "border border-white/80 bg-white/88 ring-1 ring-[var(--border)]/70",
        )}
      >
        {isColorHeader ? (
          <>
            <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full border-[46px] border-white/10" />
            <div className="pointer-events-none absolute bottom-0 left-[48%] h-28 w-28 translate-y-20 rounded-full bg-white/10" />
          </>
        ) : null}

        <div className="relative flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <Button
              variant="outline"
              size="icon"
              className={cn("lg:hidden", isColorHeader && "border-white/30 bg-white/95")}
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Abrir navegación"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1
                  className={cn(
                    "truncate font-[family-name:var(--font-brand)] text-2xl font-semibold tracking-tight",
                    isColorHeader ? "text-white" : "text-[var(--foreground)]",
                  )}
                >
                  {title}
                </h1>
                {badge ? (
                  <Tooltip content={badgeTooltip ?? `Indicador de ${title.toLowerCase()}: ${badge}`}>
                    <span className={cn(
                      "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold shadow-[0_10px_24px_-14px_rgba(38,43,62,0.7)]",
                      isColorHeader ? HEADER_BADGES[variant] : "border-[var(--border)] bg-white text-[var(--secondary)]",
                    )}>
                      {badge}
                    </span>
                  </Tooltip>
                ) : null}
              </div>
              {subtitle ? (
                <p className={cn("mt-1 line-clamp-2 text-sm", isColorHeader ? "text-white/80" : "text-[var(--muted)]")}>
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
            {isOffline ? (
              <Tooltip content="La aplicación no tiene conexión. Las ventas compatibles se guardarán localmente para sincronizarlas después."><span className="inline-flex items-center rounded-full border border-[rgba(255,179,0,0.35)] bg-[rgba(255,179,0,0.12)] px-3 py-1 text-xs font-medium text-[#7A5200]">
                Sin conexión
              </span></Tooltip>
            ) : null}
            <NotificationsMenu />

            {session ? (
              <div className={cn(
                "flex min-w-0 items-center gap-3 rounded-2xl border px-2.5 py-2 shadow-[var(--shadow-sm)]",
                isColorHeader ? "border-white/30 bg-white/95" : "border-[var(--border)] bg-white/85",
              )}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-sm font-bold text-[var(--primary-strong)]">
                  {initials}
                </div>
                {(visibleProgress.total > 0 || (offlineQueue.data?.pendingCount ?? 0) > 0 || (offlineQueue.data?.errorCount ?? 0) > 0) ? (
                  <details className="relative">
                    <summary
                      className="flex cursor-pointer list-none items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--primary-strong)] focus-visible:outline-2 focus-visible:outline-offset-2"
                      title={`${visibleProgress.confirmed} cargadas correctamente, ${Math.max(visibleProgress.pending, offlineQueue.data?.pendingCount ?? 0)} pendientes, ${Math.max(visibleProgress.errors, offlineQueue.data?.errorCount ?? 0)} con error. Abrir detalles de sincronización.`}
                      aria-label="Detalles de sincronización"
                    >
                      {visibleProgress.active ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" /> : null}
                      {visibleProgress.active
                        ? `${visibleProgress.confirmed + visibleProgress.errors}/${visibleProgress.total}`
                        : Math.max(visibleProgress.errors, offlineQueue.data?.errorCount ?? 0) > 0
                          ? `${Math.max(visibleProgress.errors, offlineQueue.data?.errorCount ?? 0)} error(es)`
                          : `${offlineQueue.data?.pendingCount ?? 0} pendiente(s)`}
                    </summary>
                    <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-xl border border-[var(--border)] bg-white p-3 text-xs text-[var(--foreground)] shadow-lg">
                      <p>Cargadas correctamente: {visibleProgress.confirmed}</p>
                      <p>Pendientes: {Math.max(visibleProgress.pending, offlineQueue.data?.pendingCount ?? 0)}</p>
                      <p>Con error: {Math.max(visibleProgress.errors, offlineQueue.data?.errorCount ?? 0)}</p>
                    </div>
                  </details>
                ) : null}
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
