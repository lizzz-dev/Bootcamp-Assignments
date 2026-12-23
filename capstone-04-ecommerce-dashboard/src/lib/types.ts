export const EXPECTED_HEADERS = [
  "Order_ID",
  "Customer_Name",
  "Product_Name",
  "Category",
  "Amount_USD",
  "Status",
  "Order_Date",
] as const;

export const ORDER_STATUSES = ["Completed", "Pending", "Cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_CATEGORIES = [
  "Electronics",
  "Audio & Wearables",
  "Home Office",
  "Accessories",
  "Smart Home",
] as const;

export interface Order {
  orderId: string;
  customerName: string;
  productName: string;
  category: string;
  amountUsd: number;
  status: OrderStatus;
  orderDate: string; // YYYY-MM-DD
  rowNumber?: number; // 1-indexed Google Sheet row (used for PATCH updates)
}

export type DataSource = "google-sheets" | "preview";
export type TimeRange = "all" | "90d" | "30d";
export type NavSection = "overview" | "orders" | "analytics" | "sync";

export interface DashboardPayload {
  orders: Order[];
  source: DataSource;
  fetchedAt: string;
  spreadsheetIdMasked: string | null;
  tabName: string;
  warning: string | null;
  warningCode: string | null;
  serviceAccountEmail: string | null;
}

export interface DashboardKpis {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number; // Exact assignment formula: Total Revenue / Total Orders
  completedAov: number; // Supplementary context: Total Revenue / Completed Orders
  pendingOrders: number;
  pendingValue: number;
  completedOrders: number;
  cancelledOrders: number;
  cancelledValue: number;
  completionRate: number;
  revenueDeltaPct: number | null;
  ordersDeltaPct: number | null;
  aovDeltaPct: number | null;
}

export interface MonthlyPoint {
  key: string; // YYYY-MM
  label: string; // e.g. Jul 26
  revenue: number;
  cumulativeRevenue: number;
  pendingValue: number;
  grossValue: number;
  orderCount: number;
  completedCount: number;
  pendingCount: number;
  cancelledCount: number;
}

export interface CategoryStat {
  category: string;
  revenue: number; // Completed revenue
  grossValue: number; // All statuses
  orderCount: number;
  completedCount: number;
  pendingCount: number;
  sharePct: number;
  avgOrderValue: number;
  color: string;
}

export interface StatusStat {
  status: OrderStatus;
  count: number;
  value: number;
  sharePct: number;
  color: string;
}

export interface ProductStat {
  productName: string;
  category: string;
  revenue: number;
  orderCount: number;
  completedCount: number;
}

export interface HealthCheckResult {
  configured: boolean;
  connected: boolean;
  mode: DataSource;
  authMethod: "inline-env" | "credentials-file" | "none";
  spreadsheetTitle: string | null;
  spreadsheetIdMasked: string | null;
  tabName: string;
  tabFound: boolean;
  availableTabs: string[];
  rowCount: number;
  headersFound: string[];
  missingHeaders: string[];
  schemaValid: boolean;
  serviceAccountEmail: string | null;
  checkedAt: string;
  error: string | null;
  hint: string | null;
}
