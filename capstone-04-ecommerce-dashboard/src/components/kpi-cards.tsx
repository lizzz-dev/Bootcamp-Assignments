"use client";

import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  DollarSign,
  ShoppingBag,
  Target,
} from "lucide-react";
import { Card } from "./ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type { DashboardKpis, MonthlyPoint } from "@/lib/types";

interface KpiCardsProps {
  kpis: DashboardKpis;
  monthly: MonthlyPoint[];
  onClickPending: () => void;
}

function MiniSparkline({
  values,
  stroke,
  fillId,
}: {
  values: number[];
  stroke: string;
  fillId: string;
}) {
  if (values.length < 2) {
    return null;
  }
  const width = 76;
  const height = 28;
  const pad = 3;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const points = values.map((v, idx) => ({
    x: pad + (idx / (values.length - 1)) * (width - pad * 2),
    y: height - pad - ((v - min) / span) * (height - pad * 2),
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${fillId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={points[points.length - 1].x}
        cy={points[points.length - 1].y}
        r="2.2"
        fill={stroke}
      />
    </svg>
  );
}

function DeltaPill({ value }: { value: number | null }) {
  if (value === null || !Number.isFinite(value)) {
    return (
      <span className="inline-flex items-center rounded-md bg-secondary px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">
        New period
      </span>
    );
  }
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums",
        positive
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
      )}
    >
      {positive ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {positive ? "+" : ""}
      {value.toFixed(1)}%
    </span>
  );
}

export function KpiCards({ kpis, monthly, onClickPending }: KpiCardsProps) {
  const revSeries = monthly.map((m) => m.revenue);
  const ordSeries = monthly.map((m) => m.orderCount);
  const aovSeries = monthly.map((m) => (m.orderCount > 0 ? m.revenue / m.orderCount : 0));
  const pendingSeries = monthly.map((m) => m.pendingCount);
  const hasPending = kpis.pendingOrders > 0;

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Total Revenue */}
      <Card className="p-5 hover:shadow-card-hover">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[12px] font-medium text-muted-foreground">
              Total Revenue
            </span>
            <div className="text-[26px] font-semibold tracking-tight text-foreground tabular-nums leading-none">
              {formatCurrency(kpis.totalRevenue, 2)}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <DollarSign className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <DeltaPill value={kpis.revenueDeltaPct} />
              <span className="truncate text-[11px] text-muted-foreground">vs prior half</span>
            </div>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">
              {kpis.completedOrders} completed orders
            </p>
          </div>
          <MiniSparkline values={revSeries} stroke="#10B981" fillId="spark-rev" />
        </div>
      </Card>

      {/* 2. Total Orders */}
      <Card className="p-5 hover:shadow-card-hover">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[12px] font-medium text-muted-foreground">
              Total Orders
            </span>
            <div className="text-[26px] font-semibold tracking-tight text-foreground tabular-nums leading-none">
              {kpis.totalOrders.toLocaleString("en-US")}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <ShoppingBag className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <DeltaPill value={kpis.ordersDeltaPct} />
              <span className="truncate text-[11px] text-muted-foreground">order volume</span>
            </div>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">
              {kpis.completionRate.toFixed(0)}% completion · {kpis.cancelledOrders} cancelled
            </p>
          </div>
          <MiniSparkline values={ordSeries} stroke="#4F46E5" fillId="spark-ord" />
        </div>
      </Card>

      {/* 3. Average Order Value (AOV = Total Revenue ÷ Total Orders) */}
      <Card className="p-5 hover:shadow-card-hover">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[12px] font-medium text-muted-foreground">
              Average Order Value
            </span>
            <div className="text-[26px] font-semibold tracking-tight text-foreground tabular-nums leading-none">
              {formatCurrency(kpis.averageOrderValue, 2)}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <Target className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <DeltaPill value={kpis.aovDeltaPct} />
              <span className="truncate text-[11px] text-muted-foreground">revenue ÷ orders</span>
            </div>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">
              Completed avg: {formatCurrency(kpis.completedAov, 0)}
            </p>
          </div>
          <MiniSparkline values={aovSeries} stroke="#0284C7" fillId="spark-aov" />
        </div>
      </Card>

      {/* 4. Pending Orders Alert Count */}
      <Card
        onClick={onClickPending}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClickPending();
          }
        }}
        className={cn(
          "cursor-pointer p-5 text-left transition-all hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          hasPending && "border-amber-500/35 bg-gradient-to-br from-card to-amber-500/[0.03]"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[12px] font-medium text-muted-foreground">
              Pending Orders Alert
            </span>
            <div className="text-[26px] font-semibold tracking-tight text-foreground tabular-nums leading-none">
              {kpis.pendingOrders.toLocaleString("en-US")}
            </div>
          </div>
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              hasPending
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            )}
          >
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5">
              {hasPending ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-live-dot" />
                  Needs fulfillment
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                  All caught up
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">
              {hasPending
                ? `${formatCurrency(kpis.pendingValue, 0)} waiting · View →`
                : "Zero orders awaiting fulfillment"}
            </p>
          </div>
          <MiniSparkline values={pendingSeries} stroke="#D97706" fillId="spark-pend" />
        </div>
      </Card>
    </section>
  );
}
