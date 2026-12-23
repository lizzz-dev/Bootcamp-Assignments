"use client";

import * as React from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { cn, formatCompactCurrency, formatCurrency } from "@/lib/utils";
import type { CategoryStat, MonthlyPoint, StatusStat } from "@/lib/types";

interface ChartsSectionProps {
  monthly: MonthlyPoint[];
  categories: CategoryStat[];
  statuses: StatusStat[];
}

type TrendMetric = "revenue" | "orders" | "cumulative";
type MixTab = "category" | "status";

export function ChartsSection({ monthly, categories, statuses }: ChartsSectionProps) {
  const [trendMetric, setTrendMetric] = React.useState<TrendMetric>("revenue");
  const [mixTab, setMixTab] = React.useState<MixTab>("category");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const totalCompletedRevenue = categories.reduce((sum, c) => sum + c.revenue, 0);
  const totalOrderCount = statuses.reduce((sum, s) => sum + s.count, 0);

  return (
    <section
      aria-label="Sales and Distribution Charts"
      className="grid grid-cols-1 gap-4 xl:grid-cols-12"
    >
      {/* Left 8 cols: Monthly Revenue & Order Trend */}
      <Card className="xl:col-span-8 flex flex-col">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3">
          <div>
            <CardTitle>
              {trendMetric === "revenue"
                ? "Monthly Revenue Trend"
                : trendMetric === "orders"
                  ? "Monthly Order Volume"
                  : "Cumulative Revenue Growth"}
            </CardTitle>
            <CardDescription className="mt-0.5">
              {trendMetric === "revenue"
                ? "Completed sales revenue (area) with pending pipeline (dashed bars)"
                : trendMetric === "orders"
                  ? "Completed vs. total orders placed per month"
                  : "Running total of completed sales across the selected timeframe"}
            </CardDescription>
          </div>

          <div className="inline-flex shrink-0 items-center rounded-lg border border-border bg-background p-0.5 self-start sm:self-auto">
            {(
              [
                { id: "revenue", label: "Revenue" },
                { id: "orders", label: "Orders" },
                { id: "cumulative", label: "Cumulative" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTrendMetric(opt.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-all",
                  trendMetric === opt.id
                    ? "bg-card text-foreground shadow-sm border border-border/60"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="flex-1 pb-5">
          {!mounted || monthly.length === 0 ? (
            <div className="flex h-[288px] items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
              {monthly.length === 0 ? "No orders in the selected timeframe." : "Loading chart…"}
            </div>
          ) : (
            <div className="h-[288px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthly} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="indigoArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid vertical={false} strokeOpacity={0.7} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tickMargin={10}
                    fontSize={11}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={54}
                    allowDecimals={trendMetric !== "orders"}
                    tickFormatter={(v: number) =>
                      trendMetric === "orders" ? String(v) : formatCompactCurrency(v)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted))", fillOpacity: 0.45 }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0].payload as MonthlyPoint;
                      return (
                        <div className="rounded-xl border border-border bg-card/95 px-3.5 py-2.5 shadow-lg backdrop-blur-sm">
                          <div className="mb-1.5 text-[11.5px] font-semibold text-foreground">
                            {label}
                          </div>
                          <div className="space-y-1 text-[11.5px] tabular-nums">
                            {trendMetric === "revenue" && (
                              <>
                                <div className="flex items-center justify-between gap-5">
                                  <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="h-2 w-2 rounded-full bg-indigo-600" />
                                    Completed Revenue
                                  </span>
                                  <span className="font-semibold text-foreground">
                                    {formatCurrency(pt.revenue, 2)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-5">
                                  <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                                    Pending Value
                                  </span>
                                  <span className="font-medium text-foreground">
                                    {formatCurrency(pt.pendingValue, 2)}
                                  </span>
                                </div>
                                <div className="border-t border-border pt-1 flex items-center justify-between gap-5 text-muted-foreground">
                                  <span>Orders placed</span>
                                  <span className="font-medium text-foreground">{pt.orderCount}</span>
                                </div>
                              </>
                            )}
                            {trendMetric === "orders" && (
                              <>
                                <div className="flex items-center justify-between gap-5">
                                  <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="h-2 w-2 rounded-full bg-indigo-600" />
                                    Total Orders
                                  </span>
                                  <span className="font-semibold text-foreground">{pt.orderCount}</span>
                                </div>
                                <div className="flex items-center justify-between gap-5">
                                  <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                    Completed
                                  </span>
                                  <span className="font-medium text-foreground">{pt.completedCount}</span>
                                </div>
                                <div className="flex items-center justify-between gap-5">
                                  <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                                    Pending
                                  </span>
                                  <span className="font-medium text-foreground">{pt.pendingCount}</span>
                                </div>
                              </>
                            )}
                            {trendMetric === "cumulative" && (
                              <>
                                <div className="flex items-center justify-between gap-5">
                                  <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                    Cumulative Revenue
                                  </span>
                                  <span className="font-semibold text-foreground">
                                    {formatCurrency(pt.cumulativeRevenue, 2)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-5 text-muted-foreground">
                                  <span>Monthly contribution</span>
                                  <span className="font-medium text-foreground">
                                    {formatCurrency(pt.revenue, 2)}
                                  </span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    }}
                  />

                  {trendMetric === "revenue" && (
                    <>
                      <Bar
                        dataKey="pendingValue"
                        fill="#F59E0B"
                        fillOpacity={0.35}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={26}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#4F46E5"
                        strokeWidth={2.25}
                        fill="url(#indigoArea)"
                        activeDot={{ r: 5, strokeWidth: 2, stroke: "#FFFFFF", fill: "#4F46E5" }}
                      />
                    </>
                  )}

                  {trendMetric === "orders" && (
                    <>
                      <Bar
                        dataKey="orderCount"
                        fill="#4F46E5"
                        fillOpacity={0.82}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={34}
                      />
                      <Bar
                        dataKey="completedCount"
                        fill="#10B981"
                        fillOpacity={0.9}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={34}
                      />
                    </>
                  )}

                  {trendMetric === "cumulative" && (
                    <Area
                      type="monotone"
                      dataKey="cumulativeRevenue"
                      stroke="#10B981"
                      strokeWidth={2.25}
                      fill="url(#emeraldArea)"
                      activeDot={{ r: 5, strokeWidth: 2, stroke: "#FFFFFF", fill: "#10B981" }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Right 4 cols: Revenue by Category / Order Status Donut */}
      <Card className="xl:col-span-4 flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <div>
            <CardTitle>{mixTab === "category" ? "Sales by Category" : "Orders by Status"}</CardTitle>
            <CardDescription className="mt-0.5">
              {mixTab === "category" ? "Completed revenue share" : "Fulfillment distribution"}
            </CardDescription>
          </div>
          <div className="inline-flex shrink-0 items-center rounded-lg border border-border bg-background p-0.5">
            {(
              [
                { id: "category", label: "Category" },
                { id: "status", label: "Status" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMixTab(opt.id)}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-medium transition-all",
                  mixTab === opt.id
                    ? "bg-card text-foreground shadow-sm border border-border/60"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between gap-3 pb-5">
          {!mounted ? (
            <div className="flex h-[180px] items-center justify-center text-xs text-muted-foreground">
              Loading breakdown…
            </div>
          ) : (
            <div className="relative h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={
                      mixTab === "category"
                        ? categories.filter((c) => c.revenue > 0)
                        : statuses.filter((s) => s.count > 0)
                    }
                    dataKey={mixTab === "category" ? "revenue" : "count"}
                    nameKey={mixTab === "category" ? "category" : "status"}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={2.5}
                    strokeWidth={0}
                  >
                    {(mixTab === "category"
                      ? categories.filter((c) => c.revenue > 0)
                      : statuses.filter((s) => s.count > 0)
                    ).map((entry) => (
                      <Cell
                        key={mixTab === "category" ? (entry as CategoryStat).category : (entry as StatusStat).status}
                        fill={entry.color}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const item = payload[0].payload as CategoryStat | StatusStat;
                      const isCat = mixTab === "category";
                      return (
                        <div className="rounded-lg border border-border bg-card/95 px-3 py-2 shadow-lg backdrop-blur-sm text-[11.5px] tabular-nums">
                          <div className="font-semibold text-foreground">
                            {isCat ? (item as CategoryStat).category : (item as StatusStat).status}
                          </div>
                          <div className="text-muted-foreground mt-0.5">
                            {isCat
                              ? `${formatCurrency((item as CategoryStat).revenue, 2)} (${item.sharePct.toFixed(1)}%)`
                              : `${(item as StatusStat).count} orders (${item.sharePct.toFixed(1)}%)`}
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground">
                  {mixTab === "category" ? "Revenue" : "Orders"}
                </span>
                <span className="text-[19px] font-semibold tracking-tight text-foreground tabular-nums">
                  {mixTab === "category"
                    ? formatCompactCurrency(totalCompletedRevenue)
                    : totalOrderCount}
                </span>
              </div>
            </div>
          )}

          {/* Clean ranked breakdown list */}
          <div className="space-y-2.5">
            {mixTab === "category"
              ? categories.slice(0, 5).map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="truncate font-medium text-foreground">{cat.category}</span>
                      </span>
                      <span className="shrink-0 tabular-nums font-medium text-foreground">
                        {formatCurrency(cat.revenue, 0)}
                        <span className="ml-1.5 text-[10.5px] font-normal text-muted-foreground">
                          {cat.sharePct.toFixed(0)}%
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(cat.sharePct, cat.revenue > 0 ? 4 : 0)}%`,
                          backgroundColor: cat.color,
                        }}
                      />
                    </div>
                  </div>
                ))
              : statuses.map((st) => (
                  <div key={st.status} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: st.color }}
                        />
                        <span className="font-medium text-foreground">{st.status}</span>
                      </span>
                      <span className="tabular-nums font-medium text-foreground">
                        {st.count} order{st.count === 1 ? "" : "s"}
                        <span className="ml-1.5 text-[10.5px] font-normal text-muted-foreground">
                          {formatCurrency(st.value, 0)}
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(st.sharePct, st.count > 0 ? 4 : 0)}%`,
                          backgroundColor: st.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
