"use client";

import { SalesLineChart } from "@/components/charts/sales-line-chart";
import { TopProductsChart } from "@/components/charts/top-products-chart";
import { AppShell } from "@/components/layout/app-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardAnalytics } from "@/lib/hooks/use-dashboard";
import { formatCurrency } from "@/lib/utils";

const quantityFormatter = new Intl.NumberFormat("es-AR");

export default function DashboardPage() {
  const { data, isLoading, isError } = useDashboardAnalytics();

  return (
    <AppShell title="Inicio" subtitle="Resumen en vivo de ventas, presión de stock y productos destacados">
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-64" />
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <Skeleton className="h-[360px]" />
            <Skeleton className="h-[360px]" />
          </div>
        </div>
      ) : null}

      {!isLoading && data ? (
        <div className="space-y-4">
          <Card className="overflow-hidden bg-white/95">
            <CardHeader className="relative pb-4">
              <div className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#00BFA5_0%,#FFB300_100%)]" />
              <CardDescription>Hoy</CardDescription>
              <CardTitle className="text-3xl sm:text-4xl">
                {formatCurrency(data.metrics.todaySales)}
              </CardTitle>
              <p className="max-w-xl text-sm text-[var(--muted)]">
                Total facturado hasta el momento, actualizado con cada venta completada del día.
              </p>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-[24px] border border-[var(--border)] bg-white/95 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  Ventas del mes
                </p>
                <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                  {formatCurrency(data.metrics.monthSales)}
                </p>
              </div>
              <div className="rounded-[24px] border border-[var(--border)] bg-white/95 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  Stock bajo
                </p>
                <p className="mt-3 text-2xl font-semibold text-[#7A5200]">
                  {data.metrics.lowStockProducts}
                </p>
              </div>
              <div className="rounded-[24px] border border-[var(--border)] bg-white/95 p-4 sm:col-span-2 xl:col-span-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  Producto más vendido
                </p>
                <p className="mt-3 text-lg font-semibold text-[var(--foreground)]">
                  {data.metrics.topSellingProduct}
                </p>
              </div>
              <div className="rounded-[24px] border border-[var(--border)] bg-white/95 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  Periodo de caja
                </p>
                <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                  {formatCurrency(data.metrics.cashPeriodSales)}
                </p>
              </div>
              <div className="rounded-[24px] border border-[var(--border)] bg-white/95 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  Productos vendidos hoy
                </p>
                <p className="mt-3 text-2xl font-semibold text-[#0F766E]">
                  {quantityFormatter.format(data.metrics.productsSoldToday)}
                </p>
              </div>
              <div className="rounded-[24px] border border-[var(--border)] bg-white/95 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  Cantidad de ventas hoy
                </p>
                <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                  {quantityFormatter.format(data.metrics.salesCountToday)}
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <Card className="bg-white/95">
              <CardHeader>
                <CardDescription>Tendencia</CardDescription>
                <CardTitle>Ventas por día</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <SalesLineChart
                    labels={data.salesByDay.map((entry) => entry.day)}
                    values={data.salesByDay.map((entry) => entry.amount)}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/95">
              <CardHeader>
                <CardDescription>Destacados</CardDescription>
                <CardTitle>Productos más vendidos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <TopProductsChart
                    labels={data.topProducts.map((entry) => entry.product)}
                    values={data.topProducts.map((entry) => entry.amount)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {isError && !data ? (
        <Card className="bg-white/95">
          <CardContent className="p-6 text-sm text-[var(--danger)]">
            No se pudieron cargar los datos del panel desde la API.
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
