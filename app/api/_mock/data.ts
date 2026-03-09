import {
  type AiMessage,
  type AnalyticsResponse,
  type CashStatus,
  type CreatePurchaseInput,
  type CreateSaleInput,
  type InventoryItem,
  type Product,
} from "@/lib/api";

type SaleRecord = {
  id: string;
  createdAt: string;
  paymentMethod: CreateSaleInput["paymentMethod"];
  items: CreateSaleInput["items"];
  total: number;
};

type PurchaseRecord = CreatePurchaseInput & {
  id: string;
  createdAt: string;
};

const defaultProducts: Product[] = [
  {
    id: "p-1",
    name: "Sparkling Water 500ml",
    barcode: "7791234567001",
    price: 2.5,
    cost: 1.2,
    stock: 42,
    category: "beverages",
    supplier: "Fresh Drinks Co",
    minimumStock: 20,
    soldCount: 0,
  },
  {
    id: "p-2",
    name: "Coffee Beans 1kg",
    barcode: "7791234567002",
    price: 14,
    cost: 8,
    stock: 21,
    category: "beverages",
    supplier: "Roasters SA",
    minimumStock: 10,
    soldCount: 0,
  },
  {
    id: "p-3",
    name: "Chocolate Bar",
    barcode: "7791234567003",
    price: 1.8,
    cost: 0.9,
    stock: 12,
    category: "snacks",
    supplier: "Sweet Market",
    minimumStock: 18,
    soldCount: 0,
  },
  {
    id: "p-4",
    name: "Oat Milk 1L",
    barcode: "7791234567004",
    price: 4.9,
    cost: 2.7,
    stock: 19,
    category: "beverages",
    supplier: "Green Farms",
    minimumStock: 12,
    soldCount: 0,
  },
  {
    id: "p-5",
    name: "Dish Soap",
    barcode: "7791234567005",
    price: 3.2,
    cost: 1.8,
    stock: 25,
    category: "cleaning",
    supplier: "Clean Home",
    minimumStock: 10,
    soldCount: 0,
  },
  {
    id: "p-6",
    name: "Rice 1kg",
    barcode: "7791234567006",
    price: 2.9,
    cost: 1.5,
    stock: 37,
    category: "general",
    supplier: "Food Partners",
    minimumStock: 14,
    soldCount: 0,
  },
];

const now = Date.now();
const oneDayMs = 24 * 60 * 60 * 1000;

let productsState: Product[] = structuredClone(defaultProducts);

let salesState: SaleRecord[] = [
  {
    id: "s-1",
    createdAt: new Date(now - oneDayMs * 2).toISOString(),
    paymentMethod: "card",
    total: 120,
    items: [
      { productId: "p-1", quantity: 20, price: 2.5 },
      { productId: "p-3", quantity: 15, price: 1.8 },
      { productId: "p-2", quantity: 3, price: 14 },
    ],
  },
  {
    id: "s-2",
    createdAt: new Date(now - oneDayMs).toISOString(),
    paymentMethod: "cash",
    total: 86,
    items: [
      { productId: "p-1", quantity: 12, price: 2.5 },
      { productId: "p-4", quantity: 8, price: 4.9 },
      { productId: "p-6", quantity: 6, price: 2.9 },
    ],
  },
  {
    id: "s-3",
    createdAt: new Date(now).toISOString(),
    paymentMethod: "mercadopago",
    total: 63,
    items: [
      { productId: "p-3", quantity: 10, price: 1.8 },
      { productId: "p-5", quantity: 5, price: 3.2 },
      { productId: "p-1", quantity: 8, price: 2.5 },
    ],
  },
];

let purchasesState: PurchaseRecord[] = [];

let cashStatusState: CashStatus = {
  expectedCash: 1450,
  actualCash: 1385,
  difference: -65,
  isOpen: true,
};

function todayKey(dateLike: string | Date) {
  return new Date(dateLike).toISOString().slice(0, 10);
}

function getTodaySalesRecords() {
  const today = todayKey(new Date());
  return salesState.filter((sale) => todayKey(sale.createdAt) === today);
}

function getMonthSalesRecords() {
  const currentMonth = new Date().toISOString().slice(0, 7);
  return salesState.filter((sale) => sale.createdAt.startsWith(currentMonth));
}

function aggregateByProduct() {
  const totals = new Map<string, number>();

  for (const sale of salesState) {
    for (const item of sale.items) {
      const amount = item.price * item.quantity;
      totals.set(item.productId, (totals.get(item.productId) ?? 0) + amount);
    }
  }

  return totals;
}

function updateSoldCounters() {
  const soldQtyMap = new Map<string, number>();

  for (const sale of salesState) {
    for (const item of sale.items) {
      soldQtyMap.set(item.productId, (soldQtyMap.get(item.productId) ?? 0) + item.quantity);
    }
  }

  productsState = productsState.map((product) => ({
    ...product,
    soldCount: soldQtyMap.get(product.id) ?? 0,
  }));
}

updateSoldCounters();

export function listProducts() {
  return productsState;
}

export function createProductRecord(payload: Omit<Product, "id">) {
  const record: Product = {
    ...payload,
    id: crypto.randomUUID(),
  };

  productsState = [record, ...productsState];
  return record;
}

export function updateProductRecord(id: string, payload: Partial<Omit<Product, "id">>) {
  const current = productsState.find((product) => product.id === id);

  if (!current) {
    return null;
  }

  const updated = { ...current, ...payload, id };

  productsState = productsState.map((product) => (product.id === id ? updated : product));
  return updated;
}

export function removeProductRecord(id: string) {
  const exists = productsState.some((product) => product.id === id);

  if (!exists) {
    return false;
  }

  productsState = productsState.filter((product) => product.id !== id);
  return true;
}

export function createSaleRecord(payload: CreateSaleInput) {
  const sale: SaleRecord = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    paymentMethod: payload.paymentMethod,
    items: payload.items,
    total: payload.total,
  };

  salesState = [sale, ...salesState];

  productsState = productsState.map((product) => {
    const soldItem = payload.items.find((item) => item.productId === product.id);

    if (!soldItem) {
      return product;
    }

    return {
      ...product,
      stock: Math.max(0, product.stock - soldItem.quantity),
      soldCount: (product.soldCount ?? 0) + soldItem.quantity,
    };
  });

  if (payload.paymentMethod === "cash") {
    cashStatusState = {
      ...cashStatusState,
      expectedCash: Number((cashStatusState.expectedCash + payload.total).toFixed(2)),
      difference: Number((cashStatusState.actualCash - (cashStatusState.expectedCash + payload.total)).toFixed(2)),
    };
  }

  return {
    id: sale.id,
    status: "ok",
  };
}

export function getTodaySalesSummary() {
  const todaysSales = getTodaySalesRecords();

  return {
    total: Number(todaysSales.reduce((sum, sale) => sum + sale.total, 0).toFixed(2)),
    transactions: todaysSales.length,
  };
}

export function getAnalyticsSummary(): AnalyticsResponse {
  const todaySales = getTodaySalesSummary().total;
  const monthSales = Number(
    getMonthSalesRecords().reduce((sum, sale) => sum + sale.total, 0).toFixed(2),
  );

  const lowStockProducts = productsState.filter(
    (product) => product.stock <= (product.minimumStock ?? 10),
  ).length;

  const topProduct = [...productsState].sort(
    (a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0),
  )[0];

  return {
    metrics: {
      todaySales,
      monthSales,
      lowStockProducts,
      topSellingProduct: topProduct?.name ?? "-",
    },
    salesByDay: getSalesByDaySummary(),
    topProducts: getSalesByProductSummary(),
    profitMargins: getProfitMarginsSummary(),
  };
}

export function getSalesByProductSummary() {
  const byProduct = aggregateByProduct();

  return [...productsState]
    .map((product) => ({
      product: product.name,
      amount: Number((byProduct.get(product.id) ?? 0).toFixed(2)),
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);
}

export function getSalesByDaySummary() {
  const output: Array<{ day: string; amount: number }> = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const current = new Date(Date.now() - offset * oneDayMs);
    const label = current.toLocaleDateString("en-US", { weekday: "short" });
    const key = todayKey(current);

    const amount = salesState
      .filter((sale) => todayKey(sale.createdAt) === key)
      .reduce((sum, sale) => sum + sale.total, 0);

    output.push({ day: label, amount: Number(amount.toFixed(2)) });
  }

  return output;
}

export function getProfitMarginsSummary() {
  const byProduct = aggregateByProduct();

  return [...productsState]
    .map((product) => {
      const revenue = byProduct.get(product.id) ?? 0;
      const qty = product.soldCount ?? 0;
      const costTotal = qty * product.cost;
      const margin = revenue > 0 ? ((revenue - costTotal) / revenue) * 100 : 0;

      return {
        product: product.name,
        amount: Number(margin.toFixed(2)),
      };
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);
}

export function getInventorySummary(): InventoryItem[] {
  return productsState.map((product) => ({
    id: product.id,
    product: product.name,
    stock: product.stock,
    minimumStock: product.minimumStock ?? 10,
    supplier: product.supplier ?? "Unknown supplier",
  }));
}

export function registerPurchase(payload: CreatePurchaseInput) {
  const record: PurchaseRecord = {
    ...payload,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  purchasesState = [record, ...purchasesState];

  const firstToken = payload.products.split(",")[0]?.trim().toLowerCase() ?? "";
  const barcodeLike = payload.products.match(/\b\d{8,14}\b/)?.[0];

  productsState = productsState.map((product) => {
    const byName = firstToken && product.name.toLowerCase().includes(firstToken);
    const byBarcode = barcodeLike && product.barcode.includes(barcodeLike);

    if (!byName && !byBarcode) {
      return product;
    }

    return {
      ...product,
      stock: product.stock + payload.quantity,
    };
  });

  return {
    id: record.id,
    status: "ok",
  };
}

export function readCashStatus() {
  return cashStatusState;
}

export function openCash() {
  cashStatusState = {
    ...cashStatusState,
    isOpen: true,
  };

  return cashStatusState;
}

export function closeCash(actualCash: number) {
  cashStatusState = {
    ...cashStatusState,
    isOpen: false,
    actualCash,
    difference: Number((actualCash - cashStatusState.expectedCash).toFixed(2)),
  };

  return cashStatusState;
}

export function answerWithMockOpenAI(question: string): AiMessage {
  const lower = question.toLowerCase();
  const top = [...productsState].sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))[0];
  const bestMargin = [...getProfitMarginsSummary()].sort((a, b) => b.amount - a.amount)[0];
  const todaySales = getTodaySalesSummary().total;

  let content = "I can help with products, sales, stock and margins.";

  if (lower.includes("sells the most") || lower.includes("vende mas")) {
    content = top
      ? `Top selling product is ${top.name} with ${(top.soldCount ?? 0).toString()} units sold.`
      : "No sales data yet.";
  } else if (lower.includes("today") || lower.includes("hoy")) {
    content = `Today's sales are $${todaySales.toFixed(2)}.`;
  } else if (lower.includes("highest profit") || lower.includes("mayor ganancia")) {
    content = bestMargin
      ? `${bestMargin.product} has the highest profit margin (${bestMargin.amount.toFixed(2)}%).`
      : "No margin data available.";
  }

  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content,
    createdAt: new Date().toISOString(),
  };
}

export function mockVisionBarcode(fileName: string) {
  const filenameCode = fileName.match(/\b\d{8,14}\b/)?.[0];

  return {
    barcode: filenameCode,
    barcodes: filenameCode ? [filenameCode] : [],
  };
}

export function mockVisionInvoice(fileName: string) {
  const detectedBarcodes = fileName.match(/\d{8,14}/g) ?? [];

  return {
    supplier: "Mock Supplier SA",
    invoiceNumber: `FAC-${new Date().getFullYear()}-0012`,
    date: new Date().toISOString().slice(0, 10),
    subtotal: 120.5,
    tax: 25.3,
    total: 145.8,
    items: [
      { description: "Sparkling Water 500ml", quantity: 24, unitPrice: 1.2, totalPrice: 28.8 },
      { description: "Chocolate Bar", quantity: 30, unitPrice: 0.9, totalPrice: 27 },
    ],
    detectedBarcodes,
    rawText: `MOCK OCR FROM ${fileName}\nSupplier: Mock Supplier SA\nTotal: 145.80`,
  };
}
