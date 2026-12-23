import type {
  CategoryStat,
  DashboardKpis,
  MonthlyPoint,
  Order,
  OrderStatus,
  ProductStat,
  StatusStat,
  TimeRange,
} from "./types";

const CATEGORY_COLORS: Record<string, string> = {
  Electronics: "#4F46E5", // Indigo
  "Audio & Wearables": "#0D9488", // Teal
  "Home Office": "#0284C7", // Sky
  "Smart Home": "#D97706", // Amber
  Accessories: "#7C3AED", // Violet
};

const FALLBACK_PALETTE = ["#4F46E5", "#0D9488", "#0284C7", "#D97706", "#7C3AED", "#64748B"];

export const STATUS_COLORS: Record<OrderStatus, string> = {
  Completed: "#10B981", // Emerald
  Pending: "#F59E0B", // Amber
  Cancelled: "#F43F5E", // Rose
};

function orderNumericSuffix(orderId: string): number {
  const match = /(\d+)$/.exec(orderId);
  return match ? Number.parseInt(match[1], 10) : 0;
}

export function sortOrdersByRecency(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => {
    const dateDiff = b.orderDate.localeCompare(a.orderDate);
    if (dateDiff !== 0) return dateDiff;
    return orderNumericSuffix(b.orderId) - orderNumericSuffix(a.orderId);
  });
}

export function filterOrdersByRange(orders: Order[], range: TimeRange): Order[] {
  if (range === "all" || orders.length === 0) return orders;
  const days = range === "30d" ? 30 : 90;

  // Anchor to the latest order date so historical/sample datasets remain meaningful
  const maxDateMs = Math.max(
    ...orders.map((o) => {
      const t = Date.parse(`${o.orderDate}T00:00:00Z`);
      return Number.isNaN(t) ? 0 : t;
    })
  );
  const cutoffMs = maxDateMs - (days - 1) * 24 * 60 * 60 * 1000;
  return orders.filter((o) => {
    const t = Date.parse(`${o.orderDate}T00:00:00Z`);
    return Number.isNaN(t) ? true : t >= cutoffMs;
  });
}

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? null : 0;
  return ((current - previous) / previous) * 100;
}

export function computeKpis(orders: Order[]): DashboardKpis {
  const totalOrders = orders.length;
  let totalRevenue = 0;
  let completedOrders = 0;
  let pendingOrders = 0;
  let pendingValue = 0;
  let cancelledOrders = 0;
  let cancelledValue = 0;

  for (const order of orders) {
    if (order.status === "Completed") {
      totalRevenue += order.amountUsd;
      completedOrders++;
    } else if (order.status === "Pending") {
      pendingOrders++;
      pendingValue += order.amountUsd;
    } else {
      cancelledOrders++;
      cancelledValue += order.amountUsd;
    }
  }

  // Assignment Option 1 exact formula: AOV = Total Revenue ÷ Total Orders
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const completedAov = completedOrders > 0 ? totalRevenue / completedOrders : 0;
  const completionRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;

  // Split chronologically into two halves for period-over-period trend deltas
  let revenueDeltaPct: number | null = null;
  let ordersDeltaPct: number | null = null;
  let aovDeltaPct: number | null = null;

  if (orders.length >= 4) {
    const chron = [...orders].sort((a, b) => a.orderDate.localeCompare(b.orderDate));
    const mid = Math.floor(chron.length / 2);
    const prev = chron.slice(0, mid);
    const curr = chron.slice(mid);

    const prevRev = prev
      .filter((o) => o.status === "Completed")
      .reduce((sum, o) => sum + o.amountUsd, 0);
    const currRev = curr
      .filter((o) => o.status === "Completed")
      .reduce((sum, o) => sum + o.amountUsd, 0);

    const prevAov = prev.length > 0 ? prevRev / prev.length : 0;
    const currAov = curr.length > 0 ? currRev / curr.length : 0;

    revenueDeltaPct = pctChange(currRev, prevRev);
    ordersDeltaPct = pctChange(curr.length, prev.length);
    aovDeltaPct = pctChange(currAov, prevAov);
  }

  return {
    totalRevenue,
    totalOrders,
    averageOrderValue,
    completedAov,
    pendingOrders,
    pendingValue,
    completedOrders,
    cancelledOrders,
    cancelledValue,
    completionRate,
    revenueDeltaPct,
    ordersDeltaPct,
    aovDeltaPct,
  };
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function computeMonthlySeries(orders: Order[]): MonthlyPoint[] {
  if (orders.length === 0) return [];

  const monthKeys = orders
    .map((o) => o.orderDate.slice(0, 7))
    .filter((k) => /^\d{4}-\d{2}$/.test(k))
    .sort();

  if (monthKeys.length === 0) return [];

  const map = new Map<string, MonthlyPoint>();
  const [startY, startM] = monthKeys[0].split("-").map(Number);
  const [endY, endM] = monthKeys[monthKeys.length - 1].split("-").map(Number);

  let y = startY;
  let m = startM;
  while (y < endY || (y === endY && m <= endM)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    map.set(key, {
      key,
      label: monthLabel(key),
      revenue: 0,
      cumulativeRevenue: 0,
      pendingValue: 0,
      grossValue: 0,
      orderCount: 0,
      completedCount: 0,
      pendingCount: 0,
      cancelledCount: 0,
    });
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }

  for (const order of orders) {
    const key = order.orderDate.slice(0, 7);
    const point = map.get(key);
    if (!point) continue;

    point.orderCount++;
    point.grossValue += order.amountUsd;
    if (order.status === "Completed") {
      point.revenue += order.amountUsd;
      point.completedCount++;
    } else if (order.status === "Pending") {
      point.pendingValue += order.amountUsd;
      point.pendingCount++;
    } else {
      point.cancelledCount++;
    }
  }

  let running = 0;
  return Array.from(map.values()).map((point) => {
    running += point.revenue;
    return { ...point, cumulativeRevenue: running };
  });
}

export function computeCategoryStats(orders: Order[]): CategoryStat[] {
  const map = new Map<
    string,
    { revenue: number; grossValue: number; orderCount: number; completedCount: number; pendingCount: number }
  >();

  for (const order of orders) {
    const prev = map.get(order.category) ?? {
      revenue: 0,
      grossValue: 0,
      orderCount: 0,
      completedCount: 0,
      pendingCount: 0,
    };
    prev.orderCount++;
    prev.grossValue += order.amountUsd;
    if (order.status === "Completed") {
      prev.revenue += order.amountUsd;
      prev.completedCount++;
    } else if (order.status === "Pending") {
      prev.pendingCount++;
    }
    map.set(order.category, prev);
  }

  const totalRev = Array.from(map.values()).reduce((sum, item) => sum + item.revenue, 0);

  return Array.from(map.entries())
    .sort((a, b) => b[1].revenue - a[1].revenue || b[1].grossValue - a[1].grossValue)
    .map(([category, stats], idx) => ({
      category,
      revenue: stats.revenue,
      grossValue: stats.grossValue,
      orderCount: stats.orderCount,
      completedCount: stats.completedCount,
      pendingCount: stats.pendingCount,
      sharePct: totalRev > 0 ? (stats.revenue / totalRev) * 100 : 0,
      avgOrderValue: stats.orderCount > 0 ? stats.revenue / stats.orderCount : 0,
      color: CATEGORY_COLORS[category] ?? FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length],
    }));
}

export function computeStatusStats(orders: Order[]): StatusStat[] {
  const buckets: Record<OrderStatus, { count: number; value: number }> = {
    Completed: { count: 0, value: 0 },
    Pending: { count: 0, value: 0 },
    Cancelled: { count: 0, value: 0 },
  };

  for (const order of orders) {
    buckets[order.status].count++;
    buckets[order.status].value += order.amountUsd;
  }

  const total = orders.length;
  return (["Completed", "Pending", "Cancelled"] as OrderStatus[]).map((status) => ({
    status,
    count: buckets[status].count,
    value: buckets[status].value,
    sharePct: total > 0 ? (buckets[status].count / total) * 100 : 0,
    color: STATUS_COLORS[status],
  }));
}

export function computeTopProducts(orders: Order[]): ProductStat[] {
  const map = new Map<string, ProductStat>();
  for (const order of orders) {
    const existing = map.get(order.productName) ?? {
      productName: order.productName,
      category: order.category,
      revenue: 0,
      orderCount: 0,
      completedCount: 0,
    };
    existing.orderCount++;
    if (order.status === "Completed") {
      existing.revenue += order.amountUsd;
      existing.completedCount++;
    }
    map.set(order.productName, existing);
  }
  return Array.from(map.values())
    .sort((a, b) => b.revenue - a.revenue || b.orderCount - a.orderCount)
    .slice(0, 6);
}

export function computeNextOrderId(orders: Order[]): string {
  const maxNum = orders.reduce((max, o) => Math.max(max, orderNumericSuffix(o.orderId)), 1000);
  return `ORD-${maxNum + 1}`;
}
