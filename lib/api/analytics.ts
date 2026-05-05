import { apiRequest } from "@/lib/api/client";
import { getCashRegisterOverview } from "@/lib/api/cash-register";
import { getSales } from "@/lib/api/sales";
import { type AnalyticsResponse, type SalesInsightsRange } from "@/lib/api/types";
import { getProducts } from "@/lib/api/products";

type BackendTopProduct = {
  name?: string;
  quantitySold?: number;
  totalRevenue?: number;
};

type BackendProfitProduct = {
  name?: string;
  marginPercentage?: number;
  estimatedProfit?: number;
};

type BackendSalesSummary = {
  total?: number;
  count?: number;
  itemsSold?: number;
  averageTicket?: number;
};

type BackendSalesByDay = Array<{
  day?: string;
  amount?: number;
}>;

function isActiveSale(status: string | undefined) {
  return status !== "cancelled";
}

function sameLocalDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export async function getAnalytics() {
  const [month, products, salesByDay, topProducts, profitMargins, cashRegister, sales] =
    await Promise.all([
      apiRequest<BackendSalesSummary>("/analytics/sales-month"),
      getProducts(),
      apiRequest<BackendSalesByDay>("/analytics/sales-by-day?days=7"),
      apiRequest<BackendTopProduct[]>("/analytics/top-products?limit=5"),
      apiRequest<BackendProfitProduct[]>("/analytics/profit-products?limit=5"),
      getCashRegisterOverview(),
      getSales(500),
    ]);

  const lowStockProducts = products.filter(
    (product) => product.stock <= (product.minimumStock ?? 0),
  ).length;
  const now = new Date();
  const activeSales = sales.filter((sale) => isActiveSale(sale.status));
  const activeToday = activeSales.filter((sale) => sameLocalDay(new Date(sale.createdAt), now));
  const activeMonth = activeSales.filter((sale) => {
    const createdAt = new Date(sale.createdAt);
    return createdAt.getFullYear() === now.getFullYear() && createdAt.getMonth() === now.getMonth();
  });
  const computedTodayTotal = activeToday.reduce((sum, sale) => sum + sale.total, 0);
  const computedTodayCount = activeToday.length;
  const computedItemsSoldToday = activeToday.reduce((sum, sale) => sum + sale.itemCount, 0);
  const computedAverageTicket =
    computedTodayCount > 0 ? Number((computedTodayTotal / computedTodayCount).toFixed(2)) : 0;

  return {
    metrics: {
      todaySales: computedTodayTotal,
      monthSales: month.total ?? activeMonth.reduce((sum, sale) => sum + sale.total, 0),
      lowStockProducts,
      topSellingProduct: topProducts[0]?.name ?? "Todavía no hay ventas",
      cashPeriodSales: cashRegister.currentSession?.salesTotal ?? 0,
      salesCountToday: computedTodayCount,
      productsSoldToday: computedItemsSoldToday,
      averageTicket: computedAverageTicket,
      hasOpenCashRegister: Boolean(cashRegister.currentSession),
    },
    salesByDay: salesByDay.map((entry) => ({
      day: entry.day ?? "",
      amount: entry.amount ?? 0,
    })),
    topProducts: topProducts.map((entry) => ({
      product: entry.name ?? "Producto sin nombre",
      amount: entry.quantitySold ?? 0,
    })),
    profitMargins: profitMargins.map((entry) => ({
      product: entry.name ?? "Producto sin nombre",
      amount: entry.marginPercentage ?? 0,
    })),
  } satisfies AnalyticsResponse;
}

export function getSalesInsightsByRange(from: string, to: string) {
  return apiRequest<SalesInsightsRange>(`/analytics/sales-insights-range?from=${from}&to=${to}`);
}
