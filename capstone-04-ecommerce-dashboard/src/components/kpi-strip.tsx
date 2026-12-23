"use client";

import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn, formatCompactCurrency, formatCurrency } from "@/lib/utils";
import type { DashboardKpis, MonthlyPoint } from "@/lib/types";

interface KpiStripProps {
  kpis: DashboardKpis;
  monthly: MonthlyPoint[];
  onClickPending: () => void;
  onOpenAnalytics: () => void;
}

function DeltaLine({ value, fallback }: { value: number | null; fallback: string }) {
  if (value === null || !Number.isFinite(value)) {
    return <div className="text-[12.5px] text-muted-foreground">{fallback}</div>;
  }
  const positive = value >= 0;
  return (
    <div className="text-[12.5px] tabular-nums">
      <span
        className={cn(
          "font-medium",
          positive ? "text-green-700 dark:text-green-300" : "text-destructive"
        )}
      >
        {positive ? "+" : ""}
        {value.toFixed(1)}%
      </span>
      <span className="text-muted-foreground"> vs prior half</span>
    </div>
  );
}

// Pure typographic 2x2 KPI ledger paired with a crisp Sales Overview chart (zero icon-tile noise, zero glow filters)
export function KpiStrip({ kpis, monthly, onClickPending, onOpenAnalytics }: KpiStripProps) {
  const [mounted, setMounted] = React.useState(false);
  const [chartMode, setChartMode] = React.useState<"revenue" | "orders">("revenue");

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card xl:col-span-12">
      <div className="grid min-w-0 grid-cols-1 xl:grid-cols-12">
        {/* Left 5 cols: Hairline-divided 2x2 KPI grid */}
        <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 xl:col-span-5 xl:border-r border-border">
          {/* 1. Total Revenue */}
          <div className="flex flex-col justify-between gap-4 border-b border-border p-5 sm:border-r">
            <div className="space-y-2 min-w-0">
              <div className="text-[13px] font-medium text-muted-foreground">
                Total Revenue
              </div>
              <div className="text-[28px] xl:text-[30px] leading-none font-medium tracking-tight text-foreground tabular-nums">
                {formatCurrency(kpis.totalRevenue, 2)}
              </div>
            </div>
            <div className="space-y-0.5">
              <DeltaLine
                value={kpis.revenueDeltaPct}
                fallback={`${kpis.completedOrders} completed orders`}
              />
              <p className="text-[11.5px] text-muted-foreground tabular-nums">
                {kpis.completedOrders} completed ({kpis.completionRate.toFixed(0)}%)
              </p>
            </div>
          </div>

          {/* 2. Total Orders */}
          <div className="flex flex-col justify-between gap-4 border-b border-border p-5">
            <div className="space-y-2 min-w-0">
              <div className="text-[13px] font-medium text-muted-foreground">
                Total Orders
              </div>
              <div className="text-[28px] xl:text-[30px] leading-none font-medium tracking-tight text-foreground tabular-nums">
                {kpis.totalOrders.toLocaleString("en-US")}
              </div>
            </div>
            <div className="space-y-0.5">
              <DeltaLine value={kpis.ordersDeltaPct} fallback="All placed orders" />
              <p className="text-[11.5px] text-muted-foreground tabular-nums">
                {kpis.cancelledOrders} cancelled ({formatCurrency(kpis.cancelledValue, 0)})
              </p>
            </div>
          </div>

          {/* 3. Average Order Value (exact assignment formula: Total Revenue ÷ Total Orders) */}
          <div className="flex flex-col justify-between gap-4 border-b border-border p-5 sm:border-r sm:border-b-0">
            <div className="space-y-2 min-w-0">
              <div className="text-[13px] font-medium text-muted-foreground">
                Average Order Value
              </div>
              <div className="text-[28px] xl:text-[30px] leading-none font-medium tracking-tight text-foreground tabular-nums">
                {formatCurrency(kpis.averageOrderValue, 2)}
              </div>
            </div>
            <div className="space-y-0.5">
              <DeltaLine value={kpis.aovDeltaPct} fallback="Revenue ÷ total orders" />
              <p className="text-[11.5px] text-muted-foreground tabular-nums">
                Completed avg {formatCurrency(kpis.completedAov, 2)}
              </p>
            </div>
          </div>

          {/* 4. Pending Orders Alert Count */}
          <button
            type="button"
            onClick={onClickPending}
            className="flex flex-col justify-between gap-4 border-t border-border p-5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:border-t-0"
          >
            <div className="space-y-2 min-w-0">
              <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                <span>Pending Orders</span>
                {kpis.pendingOrders > 0 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                )}
              </div>
              <div className="text-[28px] xl:text-[30px] leading-none font-medium tracking-tight text-foreground tabular-nums">
                {kpis.pendingOrders.toLocaleString("en-US")}
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-[12.5px]">
                {kpis.pendingOrders > 0 ? (
                  <span className="font-medium text-amber-700 dark:text-amber-300 tabular-nums">
                    {formatCurrency(kpis.pendingValue, 0)} awaiting fulfillment
                  </span>
                ) : (
                  <span className="font-medium text-green-700 dark:text-green-300">
                    All caught up
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-muted-foreground">
                View pending queue →
              </p>
            </div>
          </button>
        </div>

        {/* Right 7 cols: Clean Sales Overview ComposedChart */}
        <div className="flex min-w-0 flex-col justify-between border-t border-border p-5 xl:col-span-7 xl:border-t-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-medium text-foreground">Sales Overview</h2>
              <p className="text-[12px] text-muted-foreground">
                {chartMode === "revenue"
                  ? "Completed revenue and pending order value by month"
                  : "Orders placed and completed by month"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-md border border-border bg-muted/60 p-0.5 text-[11px]">
                {(["revenue", "orders"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setChartMode(mode)}
                    className={cn(
                      "rounded-sm px-2 py-0.5 font-medium capitalize transition-colors",
                      chartMode === mode
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onOpenAnalytics}
                title="Open Analytics"
                aria-label="Open Analytics"
                className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!mounted || monthly.length === 0 ? (
            <div className="flex h-[228px] items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
              {monthly.length === 0 ? "No orders in this range." : "Loading chart…"}
            </div>
          ) : (
            <div className="h-[228px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.75} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    fontSize={11}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    allowDecimals={chartMode !== "orders"}
                    tickFormatter={(v: number) =>
                      chartMode === "orders" ? String(v) : formatCompactCurrency(v)
                    }
                  />
                  <Tooltip
                    cursor={{ stroke: "hsl(var(--border))", strokeDasharray: "3 3" }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as MonthlyPoint;
                      return (
                        <div className="w-44 rounded-lg border border-border bg-popover px-3 py-2 text-[11.5px] text-popover-foreground shadow-md tabular-nums">
                          <div className="mb-1.5 font-medium text-foreground">{label}</div>
                          {chartMode === "revenue" ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-muted-foreground">Revenue</span>
                                <span className="font-mono font-medium">
                                  {formatCurrency(pt.revenue, 0)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-muted-foreground">Pending</span>
                                <span className="font-mono">
                                  {formatCurrency(pt.pendingValue, 0)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between border-t border-border pt-1 text-muted-foreground">
                                <span>Orders</span>
                                <span className="font-mono text-foreground">{pt.orderCount}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-muted-foreground">Placed</span>
                                <span className="font-mono font-medium">{pt.orderCount}</span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-muted-foreground">Completed</span>
                                <span className="font-mono">{pt.completedCount}</span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-muted-foreground">Pending</span>
                                <span className="font-mono">{pt.pendingCount}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />

                  {chartMode === "revenue" ? (
                    <>
                      <Bar
                        barSize={14}
                        dataKey="pendingValue"
                        fill="hsl(var(--muted-foreground))"
                        opacity={0.22}
                        radius={[4, 4, 0, 0]}
                      />
                      <Area
                        dataKey="revenue"
                        fill="hsl(var(--muted))"
                        fillOpacity={0.35}
                        stroke="hsl(var(--foreground))"
                        strokeWidth={1.75}
                        type="monotone"
                        activeDot={{
                          r: 4,
                          fill: "hsl(var(--background))",
                          stroke: "hsl(var(--foreground))",
                          strokeWidth: 2,
                        }}
                        dot={{ r: 2.5, fill: "hsl(var(--foreground))", strokeWidth: 0 }}
                      />
                    </>
                  ) : (
                    <>
                      <Bar
                        barSize={20}
                        dataKey="orderCount"
                        fill="hsl(var(--muted-foreground))"
                        opacity={0.25}
                        radius={[4, 4, 0, 0]}
                      />
                      <Area
                        dataKey="completedCount"
                        fill="none"
                        stroke="hsl(var(--foreground))"
                        strokeWidth={1.75}
                        type="monotone"
                        activeDot={{
                          r: 4,
                          fill: "hsl(var(--background))",
                          stroke: "hsl(var(--foreground))",
                          strokeWidth: 2,
                        }}
                        dot={{ r: 2.5, fill: "hsl(var(--foreground))", strokeWidth: 0 }}
                      />
                    </>
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
