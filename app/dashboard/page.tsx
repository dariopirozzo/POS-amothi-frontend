"use client";

import { AppShell } from "@/components/layout/app-shell";
import { SalesLineChart } from "@/components/charts/sales-line-chart";
import { TopProductsChart } from "@/components/charts/top-products-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardAnalytics } from "@/lib/hooks/use-dashboard";
import { formatCurrency } from "@/lib/utils";

export default function DashboardPage() {
  const { data, isLoading, isError } = useDashboardAnalytics();

  return (
    <AppShell title="Dashboard" subtitle="Realtime business overview">
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      ) : null}

      {!isLoading && data ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">
                  Today&apos;s sales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-slate-900">
                  {formatCurrency(data.metrics.todaySales)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">
                  Monthly sales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-slate-900">
                  {formatCurrency(data.metrics.monthSales)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">
                  Low stock products
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-[#F2C94C]">
                  {data.metrics.lowStockProducts}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">
                  Top selling product
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-base font-semibold text-slate-900">
                  {data.metrics.topSellingProduct}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Sales per day</CardTitle>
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

            <Card>
              <CardHeader>
                <CardTitle>Top products</CardTitle>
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
        </>
      ) : null}

      {isError && !data ? (
        <Card>
          <CardContent className="p-6 text-sm text-red-600">
            Could not load dashboard data from the API.
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
