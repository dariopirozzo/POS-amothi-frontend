export type Product = {
  id: string;
  name: string;
  barcode: string;
  price: number;
  cost: number;
  stock: number;
  category?: string;
  supplier?: string;
  minimumStock?: number;
  soldCount?: number;
};

export type DashboardMetrics = {
  todaySales: number;
  monthSales: number;
  lowStockProducts: number;
  topSellingProduct: string;
};

export type SalesByDay = {
  day: string;
  amount: number;
};

export type ProductPerformance = {
  product: string;
  amount: number;
};

export type AnalyticsResponse = {
  metrics: DashboardMetrics;
  salesByDay: SalesByDay[];
  topProducts: ProductPerformance[];
  profitMargins: ProductPerformance[];
};

export type CartItem = {
  product: Product;
  quantity: number;
  price: number;
};

export type CreateSaleInput = {
  paymentMethod: "cash" | "transfer" | "card" | "mercadopago";
  items: Array<{
    productId: string;
    quantity: number;
    price: number;
  }>;
  total: number;
};

export type InventoryItem = {
  id: string;
  product: string;
  stock: number;
  minimumStock: number;
  supplier: string;
};

export type CreatePurchaseInput = {
  supplier: string;
  products: string;
  quantity: number;
  price: number;
  invoiceImageUrl?: string;
};

export type CashStatus = {
  expectedCash: number;
  actualCash: number;
  difference: number;
  isOpen: boolean;
};

export type AiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type InvoiceOcrItem = {
  description: string;
  quantity?: number;
  unitPrice?: number;
  totalPrice?: number;
};

export type InvoiceOcrResponse = {
  supplier?: string;
  invoiceNumber?: string;
  date?: string;
  subtotal?: number;
  tax?: number;
  total?: number;
  items?: InvoiceOcrItem[];
  detectedBarcodes?: string[];
  rawText?: string;
};

export type BarcodeDetectionResponse = {
  barcode?: string;
  barcodes?: string[];
};

export type LiveSaleEvent = {
  type: "sale.created";
  payload: {
    amount: number;
    productIds?: string[];
  };
};

export type LiveStockEvent = {
  type: "stock.updated";
  payload: {
    productId: string;
    stock: number;
  };
};

export type LiveEvent = LiveSaleEvent | LiveStockEvent;
