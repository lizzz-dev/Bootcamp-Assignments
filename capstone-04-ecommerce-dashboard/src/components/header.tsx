"use client";

import * as React from "react";
import { Menu, Plus, RefreshCw, Store } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { ThemeToggle } from "./ui/theme-toggle";
import { cn, formatTimestamp } from "@/lib/utils";
import type { DataSource, NavSection, TimeRange } from "@/lib/types";

interface HeaderProps {
  activeSection: NavSection;
  source: DataSource;
  fetchedAt: string;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenMobileMenu: () => void;
  onOpenAddOrder: () => void;
  onNavigateSync: () => void;
}

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: "E-Commerce Sales & Order Dashboard",
    subtitle: "Executive overview for Store Owner & Operations Manager",
  },
  orders: {
    title: "Order Management Ledger",
    subtitle: "Search, filter, update fulfillment status, or export CSV",
  },
  analytics: {
    title: "Revenue & Category Analytics",
    subtitle: "Category performance, AOV comparison, and fulfillment trends",
  },
  sync: {
    title: "Google Sheets Sync & Setup",
    subtitle: "Live Service Account diagnostics, schema check & setup guide",
  },
};

const RANGE_OPTIONS: Array<{ value: TimeRange; label: string }> = [
  { value: "all", label: "All Time" },
  { value: "90d", label: "90d" },
  { value: "30d", label: "30d" },
];

export function Header({
  activeSection,
  source,
  fetchedAt,
  timeRange,
  onTimeRangeChange,
  refreshing,
  onRefresh,
  onOpenMobileMenu,
  onOpenAddOrder,
  onNavigateSync,
}: HeaderProps) {
  const meta = SECTION_META[activeSection];
  const isLive = source === "google-sheets";
  const showRangePicker = activeSection === "overview" || activeSection === "analytics";

  return (
    <header className="sticky top-0 z-20 flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card/85 px-4 py-2.5 backdrop-blur-md sm:px-6">
      {/* Left: Mobile toggle + Title + Domain indicator */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground lg:hidden hover:bg-accent"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[15px] font-semibold tracking-tight text-foreground sm:text-[16px]">
              {meta.title}
            </h1>
            <Badge variant="indigo" className="hidden sm:inline-flex">
              <Store className="h-3 w-3" />
              E-Commerce
            </Badge>
            <button
              type="button"
              onClick={onNavigateSync}
              className="focus:outline-none"
              title="Open Google Sheets sync diagnostics"
            >
              <Badge variant={isLive ? "success" : "warning"} className="cursor-pointer hover:opacity-85">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isLive ? "bg-emerald-500 animate-live-dot" : "bg-amber-500"
                  )}
                />
                {isLive ? "Live Sheet" : "Sample Preview"}
              </Badge>
            </button>
          </div>
          <p className="hidden truncate text-[11.5px] text-muted-foreground sm:block">
            {meta.subtitle}
            <span className="mx-1.5 text-border">·</span>
            <span className="tabular-nums">Updated {formatTimestamp(fetchedAt)}</span>
          </p>
        </div>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-2">
        {showRangePicker && (
          <div
            role="group"
            aria-label="Filter timeframe"
            className="hidden items-center rounded-lg border border-border bg-background p-0.5 md:flex"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onTimeRangeChange(opt.value)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-all",
                  timeRange === opt.value
                    ? "bg-card text-foreground shadow-sm border border-border/60"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={refreshing}
          title="Refresh data from source"
          className="h-8"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          <span className="hidden sm:inline">{refreshing ? "Syncing…" : "Refresh"}</span>
        </Button>

        <ThemeToggle />

        <Button size="sm" onClick={onOpenAddOrder} className="h-8">
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Order</span>
        </Button>
      </div>
    </header>
  );
}
