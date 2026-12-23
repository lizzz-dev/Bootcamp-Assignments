"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Layers } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils";
import type { CategoryStat, DashboardKpis, MonthlyPoint, ProductStat } from "@/lib/types";

interface AnalyticsViewProps {
  kpis: DashboardKpis;
  categories: CategoryStat[];
  monthly: MonthlyPoint[];
  topProducts: ProductStat[];
}

const MONO_SHADES = [
  "hsl(var(--chart-5))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-1))",
];

export function AnalyticsView({ kpis, categories, monthly, topProducts }: AnalyticsViewProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const topCategory = categories[0];

  return (
    <div className="space-y-4">
      {/* Pure typographic summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="text-[13px] font-medium text-muted-foreground">Top Category</div>
          <div className="mt-2 truncate text-2xl font-medium tracking-tight text-foreground">
            {topCategory ? topCategory.category : "—"}
          </div>
          <div className="mt-1 text-xs text-muted-foreground tabular-nums">
            {topCategory
              ? `${formatCurrency(topCategory.revenue, 0)} (${topCategory.sharePct.toFixed(1)}% share)`
              : "No completed revenue"}
          </div>
        </Card>

        <Card className="p-5">
          <div className="text-[13px] font-medium text-muted-foreground">Fulfillment Rate</div>
          <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums">
            {kpis.completionRate.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-muted-foreground tabular-nums">
            {kpis.completedOrders} of {kpis.totalOrders} orders completed
          </div>
        </Card>

        <Card className="p-5">
          <div className="text-[13px] font-medium text-muted-foreground">Completed-Only AOV</div>
          <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums">
            {formatCurrency(kpis.completedAov, 2)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground tabular-nums">
            Cancelled value {formatCurrency(kpis.cancelledValue, 0)}
          </div>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-normal">
              Revenue by Category
            </CardTitle>
            <CardDescription className="text-foreground text-xl tracking-tight tabular-nums">
              {formatCurrency(kpis.totalRevenue, 0)} total
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-5">
            {mounted ? (
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categories}
                    layout="vertical"
                    margin={{ top: 8, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => formatCompactCurrency(v)}
                    />
                    <YAxis
                      type="category"
                      dataKey="category"
                      axisLine={false}
                      tickLine={false}
                      width={118}
                    />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted))", fillOpacity: 0.45 }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const c = payload[0].payload as CategoryStat;
                        return (
                          <div className="rounded-lg border border-border bg-popover px-3 py-2 text-[11.5px] text-popover-foreground shadow-lg tabular-nums">
                            <div className="font-medium">{c.category}</div>
                            <div className="text-muted-foreground mt-0.5">
                              Revenue: <span className="font-medium text-foreground">{formatCurrency(c.revenue, 2)}</span>
                            </div>
                            <div className="text-muted-foreground">
                              Orders: {c.orderCount} · AOV: {formatCurrency(c.avgOrderValue, 2)}
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="revenue" radius={[0, 6, 6, 0]} barSize={26}>
                      {categories.map((cat, idx) => (
                        <Cell key={cat.category} fill={MONO_SHADES[idx % MONO_SHADES.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[290px]" />
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-normal">
              Order Status by Month
            </CardTitle>
            <CardDescription className="text-foreground text-xl tracking-tight tabular-nums">
              {kpis.totalOrders} placed
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-5">
            {mounted ? (
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.7} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} />
                    <YAxis axisLine={false} tickLine={false} allowDecimals={false} width={32} />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted))", fillOpacity: 0.45 }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const pt = payload[0].payload as MonthlyPoint;
                        return (
                          <div className="rounded-lg border border-border bg-popover px-3 py-2 text-[11.5px] text-popover-foreground shadow-lg tabular-nums">
                            <div className="font-medium mb-1">{label}</div>
                            <div className="text-green-700 dark:text-green-300">Completed: {pt.completedCount}</div>
                            <div className="text-amber-700 dark:text-amber-300">Pending: {pt.pendingCount}</div>
                            <div className="text-destructive">Cancelled: {pt.cancelledCount}</div>
                          </div>
                        );
                      }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11.5px", paddingTop: "8px" }} />
                    <Bar dataKey="completedCount" name="Completed" stackId="a" fill="hsl(var(--chart-3))" maxBarSize={36} />
                    <Bar dataKey="pendingCount" name="Pending" stackId="a" fill="hsl(var(--chart-2))" maxBarSize={36} />
                    <Bar
                      dataKey="cancelledCount"
                      name="Cancelled"
                      stackId="a"
                      fill="hsl(var(--chart-1))"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[290px]" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom matrix */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-muted-foreground text-sm font-normal">
              Top Performing Products
            </CardTitle>
            <CardDescription className="text-foreground text-xl tracking-tight">
              Ranked by revenue
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {topProducts.map((prod, idx) => (
              <div
                key={prod.productName}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-muted text-[11px] font-medium text-foreground tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-foreground">
                      {prod.productName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{prod.category}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-[13px] font-medium text-foreground">
                    {formatCurrency(prod.revenue, 0)}
                  </div>
                  <div className="text-[10.5px] text-muted-foreground">
                    {prod.completedCount} sold
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-7 overflow-hidden">
          <CardHeader className="flex flex-row items-start justify-between pb-3">
            <div>
              <CardTitle className="text-muted-foreground text-sm font-normal">
                Category Summary Matrix
              </CardTitle>
              <CardDescription className="text-foreground text-xl tracking-tight">
                {categories.length} categories
              </CardDescription>
            </div>
            <Layers className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-t border-border">
                  <tr className="h-10 text-muted-foreground">
                    <th className="px-5 font-normal">Category</th>
                    <th className="px-4 text-right font-normal">Orders</th>
                    <th className="px-4 text-right font-normal">Pending</th>
                    <th className="px-4 text-right font-normal">AOV</th>
                    <th className="px-5 text-right font-normal">Completed Rev</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {categories.map((cat, idx) => (
                    <tr key={cat.category} className="border-t border-border/60 hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2 font-medium text-foreground">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: MONO_SHADES[idx % MONO_SHADES.length] }}
                          />
                          {cat.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{cat.orderCount}</td>
                      <td className="px-4 py-3 text-right">
                        {cat.pendingCount > 0 ? (
                          <Badge variant="warning">{cat.pendingCount}</Badge>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {formatCurrency(cat.avgOrderValue, 2)}
                      </td>
                      <td className="px-5 py-3 text-right font-medium text-foreground">
                        {formatCurrency(cat.revenue, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
