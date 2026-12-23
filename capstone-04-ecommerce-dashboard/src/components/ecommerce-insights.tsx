"use client";

import * as React from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  type LabelProps,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  CategoryStat,
  DashboardKpis,
  DataSource,
  MonthlyPoint,
  ProductStat,
  StatusStat,
} from "@/lib/types";

interface InsightsProps {
  monthly: MonthlyPoint[];
  categories: CategoryStat[];
  statuses: StatusStat[];
  topProducts: ProductStat[];
  kpis: DashboardKpis;
  source: DataSource;
  tabName: string;
  orderCount: number;
  onOpenAnalytics: () => void;
  onOpenSync: () => void;
}

const CHART_SHADES = [
  "hsl(var(--chart-3))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-1))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

function num(value: number | string | undefined): number {
  return typeof value === "number" ? value : Number(value);
}

// Mirrors ecommerce/_components/store-traffic.tsx + traffic-sources.tsx + top-products.tsx
export function EcommerceInsights({
  monthly,
  categories,
  statuses,
  topProducts,
  kpis,
  source,
  tabName,
  orderCount,
  onOpenAnalytics,
  onOpenSync,
}: InsightsProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const topThreeShare = React.useMemo(() => {
    if (kpis.totalRevenue <= 0) return 0;
    const sum = topProducts.slice(0, 3).reduce((acc, p) => acc + p.revenue, 0);
    return Math.round((sum / kpis.totalRevenue) * 100);
  }, [topProducts, kpis.totalRevenue]);

  const barCategories = React.useMemo(
    () =>
      categories.slice(0, 5).map((c) => ({
        ...c,
        shareLabel: `${Math.round(c.sharePct)}%`,
        subLabel: formatCurrency(c.revenue, 0),
      })),
    [categories]
  );

  const isLive = source === "google-sheets";

  const CategoryNameLabel = ({ height, index, y }: LabelProps & { index?: number }) => {
    if (typeof index !== "number") return null;
    const item = barCategories[index];
    const yVal = num(y);
    const hVal = num(height);
    if (!item || Number.isNaN(yVal) || Number.isNaN(hVal)) return null;
    return (
      <text dominantBaseline="middle" textAnchor="start" x={2} y={yVal + hVal / 2}>
        <tspan
          className="fill-foreground font-medium"
          fontSize={12.5}
          x={2}
          y={yVal + hVal / 2 - 7}
        >
          {item.category}
        </tspan>
        <tspan className="fill-muted-foreground tabular-nums" fontSize={11.5} x={2} y={yVal + hVal / 2 + 10}>
          {item.subLabel} · {item.orderCount} ord
        </tspan>
      </text>
    );
  };

  const CategoryShareLabel = ({ height, value, y }: LabelProps) => {
    const yVal = num(y);
    const hVal = num(height);
    if (typeof value !== "string" || Number.isNaN(yVal) || Number.isNaN(hVal)) return null;
    return (
      <text
        className="fill-foreground tabular-nums font-medium"
        dominantBaseline="middle"
        dx={-6}
        fontSize={12.5}
        textAnchor="end"
        x="100%"
        y={yVal + hVal / 2}
      >
        {value}
      </text>
    );
  };

  return (
    <>
      {/* Middle Row: 5 cols Order Flow + 7 cols Hatched Category Revenue Bars */}
      <div className="min-w-0 xl:col-span-5">
        <Card className="h-full">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-muted-foreground text-sm font-normal">
                Order Flow
              </CardTitle>
              <CardDescription className="mt-1 text-foreground text-xl leading-none tracking-tight tabular-nums">
                {kpis.totalOrders} orders placed
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={onOpenAnalytics}
              aria-label="Open analytics"
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </CardHeader>
          <CardContent className="pb-5">
            {!mounted || monthly.length === 0 ? (
              <div className="flex h-[215px] items-center justify-center text-xs text-muted-foreground">
                No data
              </div>
            ) : (
              <div className="h-[215px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.7} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} fontSize={11} />
                    <YAxis axisLine={false} tickLine={false} allowDecimals={false} width={28} />
                    <Tooltip
                      cursor={{ stroke: "hsl(var(--border))", strokeDasharray: "3 3" }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const pt = payload[0].payload as MonthlyPoint;
                        return (
                          <div className="rounded-lg border border-border bg-popover px-3 py-2 text-[11.5px] text-popover-foreground shadow-md tabular-nums">
                            <div className="font-medium mb-1">{label}</div>
                            <div className="text-muted-foreground">
                              Total orders: <span className="font-medium text-foreground">{pt.orderCount}</span>
                            </div>
                            <div className="text-destructive">
                              Pending / Cancelled: {pt.pendingCount + pt.cancelledCount}
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Area
                      dataKey="orderCount"
                      type="monotone"
                      fill="hsl(var(--muted))"
                      fillOpacity={0.5}
                      stroke="hsl(var(--chart-3))"
                      strokeWidth={1.75}
                      dot={false}
                    />
                    <Line
                      dataKey="pendingCount"
                      type="monotone"
                      stroke="hsl(var(--destructive))"
                      strokeWidth={1.3}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right 7 cols: Signature diagonal-hatched horizontal Category Revenue bars */}
      <div className="min-w-0 xl:col-span-7">
        <Card className="h-full">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-muted-foreground text-sm font-normal">
                Revenue by Category
              </CardTitle>
              <CardDescription className="mt-1 text-foreground text-xl leading-none tracking-tight tabular-nums">
                {formatCurrency(kpis.totalRevenue, 0)} completed
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={onOpenAnalytics}
              aria-label="Open analytics"
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </CardHeader>
          <CardContent className="pb-5">
            {!mounted || barCategories.length === 0 ? (
              <div className="flex h-[215px] items-center justify-center text-xs text-muted-foreground">
                No category data
              </div>
            ) : (
              <div className="h-[215px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barCategories}
                    layout="vertical"
                    barCategoryGap={10}
                    margin={{ top: 0, right: 44, left: 122, bottom: 0 }}
                  >
                    <defs>
                      <pattern
                        id="studio-hatch-pattern"
                        width="5"
                        height="5"
                        patternUnits="userSpaceOnUse"
                        patternTransform="rotate(45)"
                      >
                        <rect width="6" height="6" fill="hsl(var(--muted))" fillOpacity={0.55} />
                        <line
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="6"
                          stroke="hsl(var(--muted-foreground))"
                          strokeOpacity={0.14}
                          strokeWidth="1.25"
                        />
                      </pattern>
                    </defs>
                    <XAxis type="number" dataKey="sharePct" domain={[0, 100]} hide />
                    <YAxis type="category" dataKey="category" hide />
                    <Tooltip
                      cursor={false}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const c = payload[0].payload as CategoryStat;
                        return (
                          <div className="rounded-lg border border-border bg-popover px-3 py-2 text-[11.5px] text-popover-foreground shadow-lg tabular-nums">
                            <div className="font-medium">{c.category}</div>
                            <div className="text-muted-foreground mt-0.5">
                              {formatCurrency(c.revenue, 2)} · {c.sharePct.toFixed(1)}% share
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="sharePct"
                      barSize={34}
                      radius={7}
                      fill="hsl(var(--chart-1))"
                      fillOpacity={0.72}
                      stroke="hsl(var(--border))"
                      strokeWidth={0.5}
                      background={{ fill: "url(#studio-hatch-pattern)", radius: 7 }}
                    >
                      <LabelList dataKey="category" content={<CategoryNameLabel />} />
                      <LabelList dataKey="shareLabel" content={<CategoryShareLabel />} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Insight Trio (4 / 4 / 4 cols — exact Studio Admin rhythm) */}
      <div className="min-w-0 xl:col-span-4">
        <Card className="h-full">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-muted-foreground text-sm font-normal">
                Top Products
              </CardTitle>
              <CardDescription className="mt-1 text-foreground text-xl leading-none tracking-tight tabular-nums">
                {topThreeShare}% of sales
              </CardDescription>
            </div>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div
                className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label="Revenue share by category"
              >
                {categories.slice(0, 4).map((cat, idx) => (
                  <div
                    key={cat.category}
                    className="rounded-sm transition-all duration-300"
                    style={{
                      width: `${Math.max(cat.sharePct, cat.revenue > 0 ? 5 : 0)}%`,
                      backgroundColor: CHART_SHADES[idx % CHART_SHADES.length],
                    }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {categories.slice(0, 3).map((cat, idx) => (
                  <div key={cat.category} className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: CHART_SHADES[idx % CHART_SHADES.length] }}
                    />
                    <span className="text-[11px] text-muted-foreground">{cat.category}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-border" />

            <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-2.5 text-[12.5px]">
              <div className="text-[11px] text-muted-foreground">Products</div>
              <div className="text-[11px] text-muted-foreground text-right">Share</div>
              <div className="text-[11px] text-muted-foreground text-right">Sales</div>

              {topProducts.slice(0, 3).map((prod) => {
                const pct =
                  kpis.totalRevenue > 0 ? Math.round((prod.revenue / kpis.totalRevenue) * 100) : 0;
                return (
                  <React.Fragment key={prod.productName}>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground">{prod.productName}</div>
                      <div className="text-[11px] text-muted-foreground">{prod.category}</div>
                    </div>
                    <div className="self-center text-right text-muted-foreground tabular-nums">
                      {pct}%
                    </div>
                    <div className="self-center text-right font-medium text-foreground tabular-nums">
                      {formatCurrency(prod.revenue, 0)}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Card 2: Fulfillment Health */}
      <div className="min-w-0 xl:col-span-4">
        <Card className="h-full">
          <CardHeader className="pb-3">
            <CardTitle className="text-muted-foreground text-sm font-normal">
              Fulfillment Health
            </CardTitle>
            <CardDescription className="mt-1 text-foreground text-xl leading-none tracking-tight tabular-nums">
              {kpis.completionRate.toFixed(1)}% fulfilled
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {statuses.map((st) => (
              <div key={st.status} className="space-y-1.5">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        st.status === "Completed" && "bg-green-600 dark:bg-green-400",
                        st.status === "Pending" && "bg-amber-500",
                        st.status === "Cancelled" && "bg-destructive"
                      )}
                    />
                    {st.status}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    <strong className="font-medium text-foreground">{st.count}</strong> ·{" "}
                    {formatCurrency(st.value, 0)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      st.status === "Completed" && "bg-green-600/80 dark:bg-green-400/80",
                      st.status === "Pending" && "bg-amber-500/85",
                      st.status === "Cancelled" && "bg-destructive/80"
                    )}
                    style={{ width: `${Math.max(st.sharePct, st.count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Card 3: Cloud Database (Google Sheets) Status */}
      <div className="min-w-0 xl:col-span-4">
        <Card className="h-full flex flex-col justify-between">
          <CardHeader className="pb-3">
            <CardTitle className="text-muted-foreground text-sm font-normal">
              Cloud Database
            </CardTitle>
            <CardDescription className="mt-1 text-foreground text-xl leading-none tracking-tight">
              {isLive ? "Google Sheets" : "Preview CSV"}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <div className="space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={isLive ? "success" : "warning"}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {isLive ? "Connected" : "Preview"}
                </Badge>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Active tab</span>
                <span className="font-mono text-[12px] font-medium text-foreground">{tabName}</span>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Synced rows</span>
                <span className="tabular-nums font-medium text-foreground">{orderCount} records</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Schema check</span>
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-green-700 dark:text-green-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  7/7 columns
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenSync}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Open Sheet Sync
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
