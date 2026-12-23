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
import { Award, CheckCircle2, Layers, TrendingUp } from "lucide-react";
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

export function AnalyticsView({ kpis, categories, monthly, topProducts }: AnalyticsViewProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const topCategory = categories[0];

  return (
    <div className="space-y-5">
      {/* Compact highlight strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-muted-foreground">Top Category</div>
            <div className="truncate text-[16px] font-semibold text-foreground">
              {topCategory ? topCategory.category : "—"}
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              {topCategory
                ? `${formatCurrency(topCategory.revenue, 0)} (${topCategory.sharePct.toFixed(1)}% share)`
                : "No completed revenue"}
            </div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-muted-foreground">Fulfillment Rate</div>
            <div className="text-[16px] font-semibold text-foreground tabular-nums">
              {kpis.completionRate.toFixed(1)}%
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              {kpis.completedOrders} of {kpis.totalOrders} orders completed
            </div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-muted-foreground">Completed-Only AOV</div>
            <div className="text-[16px] font-semibold text-foreground tabular-nums">
              {formatCurrency(kpis.completedAov, 2)}
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              Cancelled value: {formatCurrency(kpis.cancelledValue, 0)}
            </div>
          </div>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Completed Revenue by Category */}
        <Card className="xl:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle>Revenue by Category</CardTitle>
            <CardDescription>Completed sales value compared across product categories</CardDescription>
          </CardHeader>
          <CardContent className="pb-5">
            {mounted ? (
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categories}
                    layout="vertical"
                    margin={{ top: 8, right: 24, left: 10, bottom: 0 }}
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
                          <div className="rounded-xl border border-border bg-card/95 px-3 py-2 shadow-lg text-[11.5px] tabular-nums">
                            <div className="font-semibold text-foreground">{c.category}</div>
                            <div className="text-muted-foreground mt-0.5">
                              Revenue: <span className="font-semibold text-foreground">{formatCurrency(c.revenue, 2)}</span>
                            </div>
                            <div className="text-muted-foreground">
                              Orders: {c.orderCount} · AOV: {formatCurrency(c.avgOrderValue, 2)}
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="revenue" radius={[0, 6, 6, 0]} barSize={26}>
                      {categories.map((cat) => (
                        <Cell key={cat.category} fill={cat.color} />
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

        {/* Monthly Order Status Stacked Bar */}
        <Card className="xl:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle>Order Status by Month</CardTitle>
            <CardDescription>Completed, pending, and cancelled counts over time</CardDescription>
          </CardHeader>
          <CardContent className="pb-5">
            {mounted ? (
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeOpacity={0.7} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} />
                    <YAxis axisLine={false} tickLine={false} allowDecimals={false} width={36} />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted))", fillOpacity: 0.45 }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const pt = payload[0].payload as MonthlyPoint;
                        return (
                          <div className="rounded-xl border border-border bg-card/95 px-3 py-2 shadow-lg text-[11.5px] tabular-nums">
                            <div className="font-semibold text-foreground mb-1">{label}</div>
                            <div className="text-emerald-600 dark:text-emerald-400">Completed: {pt.completedCount}</div>
                            <div className="text-amber-600 dark:text-amber-400">Pending: {pt.pendingCount}</div>
                            <div className="text-rose-600 dark:text-rose-400">Cancelled: {pt.cancelledCount}</div>
                          </div>
                        );
                      }}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "11.5px", paddingTop: "8px" }}
                    />
                    <Bar dataKey="completedCount" name="Completed" stackId="a" fill="#10B981" maxBarSize={38} />
                    <Bar dataKey="pendingCount" name="Pending" stackId="a" fill="#F59E0B" maxBarSize={38} />
                    <Bar
                      dataKey="cancelledCount"
                      name="Cancelled"
                      stackId="a"
                      fill="#F43F5E"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={38}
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

      {/* Bottom: Top Products + Category Table */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle>Top Performing Products</CardTitle>
            <CardDescription>Ranked by completed revenue</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {topProducts.map((prod, idx) => (
              <div
                key={prod.productName}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/50 px-3 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-secondary text-[11px] font-semibold text-foreground tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-foreground">
                      {prod.productName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{prod.category}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-[12.5px] font-semibold text-foreground">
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
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Category Summary Matrix</CardTitle>
                <CardDescription>Detailed breakdown including pending backlog</CardDescription>
              </div>
              <Layers className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="border-y border-border/70 bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-right">Orders</th>
                    <th className="px-4 py-2.5 text-right">Pending</th>
                    <th className="px-4 py-2.5 text-right">AOV</th>
                    <th className="px-5 py-2.5 text-right">Completed Rev</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 tabular-nums">
                  {categories.map((cat) => (
                    <tr key={cat.category} className="hover:bg-accent/40 transition-colors">
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2 font-medium text-foreground">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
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
                      <td className="px-5 py-3 text-right font-semibold text-foreground">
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
