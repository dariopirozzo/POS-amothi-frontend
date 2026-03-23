"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, X } from "lucide-react";

import { NAV_ITEMS } from "@/components/layout/nav-items";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStore } from "@/store/useStore";

type SidebarProps = {
  mobile?: boolean;
};

export function Sidebar({ mobile = false }: SidebarProps) {
  const pathname = usePathname();
  const { setMobileSidebarOpen } = useStore();

  return (
    <aside
      className={cn(
        "flex h-full w-full min-w-0 flex-col rounded-[32px] border border-[var(--border)] bg-[rgba(248,251,248,0.9)] p-4 shadow-[0_24px_50px_-36px_rgba(28,39,39,0.34)] backdrop-blur",
        mobile && "rounded-none border-0 bg-[var(--background)] shadow-none",
      )}
    >
      {mobile ? (
        <div className="mb-4 flex justify-end">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Cerrar navegación"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      ) : null}

      <div className={cn("mb-6 px-2", mobile && "pt-1")}>
        <Link href="/dashboard" onClick={() => setMobileSidebarOpen(false)} className="block">
          <h2 className="font-[family:var(--font-brand)] text-[2.7rem] font-bold leading-none tracking-[0.01em] text-[var(--primary)] drop-shadow-[0_4px_0_rgba(8,137,123,0.24)]">
            Amothi
          </h2>
          <div className="mt-3 h-px w-20 bg-[linear-gradient(90deg,rgba(0,191,165,0.95)_0%,rgba(0,191,165,0.1)_100%)]" />
        </Link>
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileSidebarOpen(false)}
              className={cn(
                "group flex items-center justify-between rounded-[22px] border px-4 py-3 transition-all duration-200",
                isActive
                  ? "border-[rgba(0,191,165,0.18)] bg-[rgba(0,191,165,0.12)] text-[var(--primary-strong)]"
                  : "border-transparent bg-transparent text-[var(--secondary)] hover:border-[var(--border)] hover:bg-white/72",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-colors",
                    isActive
                      ? "border-transparent bg-[var(--primary-strong)] text-white"
                      : "border-[var(--border)] bg-white/84 text-[var(--secondary)] group-hover:border-[var(--primary)]/30",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate text-sm font-medium">{item.label}</span>
              </div>
              <ChevronRight
                className={cn(
                  "h-4 w-4 transition-transform group-hover:translate-x-0.5",
                  isActive ? "text-[var(--primary-strong)]" : "text-[var(--muted)]",
                )}
              />
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
