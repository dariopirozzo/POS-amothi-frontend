"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { TopNavbar } from "@/components/layout/top-navbar";
import { cn } from "@/lib/utils";
import { useStore } from "@/store/useStore";

type AppShellProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
};

export function AppShell({ title, subtitle, children, className }: AppShellProps) {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useStore();

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="flex min-h-screen">
        <div className="hidden md:block">
          <Sidebar />
        </div>

        {mobileSidebarOpen ? (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <button
              className="flex-1 bg-black/30"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close menu overlay"
            />
            <div className="h-full w-[280px] bg-white shadow-xl">
              <Sidebar mobile />
            </div>
          </div>
        ) : null}

        <div className="flex min-h-screen flex-1 flex-col">
          <TopNavbar title={title} subtitle={subtitle} />
          <main className={cn("flex-1 p-4 md:p-6", className)}>{children}</main>
        </div>
      </div>
    </div>
  );
}
