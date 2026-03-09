"use client";

import { ProfitMarginsChart } from "@/components/charts/profit-margins-chart";
import { SalesLineChart } from "@/components/charts/sales-line-chart";
import { TopProductsChart } from "@/components/charts/top-products-chart";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useProfitMargins,
  useSalesByDay,
  useSalesByProduct,
} from "@/lib/hooks/use-reports";

export default function ReportsPage() {
  const salesByProduct = useSalesByProduct();
  const salesByDay = useSalesByDay();
  const profitMargins = useProfitMargins();

  const loading = salesByProduct.isLoading || salesByDay.isLoading || profitMargins.isLoading;

  return (
    <AppShell title="Reports" subtitle="Sales and profitability analytics">
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
          <Skeleton className="h-80 lg:col-span-2" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Sales by product</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <TopProductsChart
                  labels={(salesByProduct.data ?? []).map((entry) => entry.product)}
                  values={(salesByProduct.data ?? []).map((entry) => entry.amount)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sales by day</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <SalesLineChart
                  labels={(salesByDay.data ?? []).map((entry) => entry.day)}
                  values={(salesByDay.data ?? []).map((entry) => entry.amount)}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Profit margins</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ProfitMarginsChart
                  labels={(profitMargins.data ?? []).map((entry) => entry.product)}
                  values={(profitMargins.data ?? []).map((entry) => entry.amount)}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
