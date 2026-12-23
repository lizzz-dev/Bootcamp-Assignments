"use client";

import * as React from "react";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Database,
  LayoutDashboard,
  ShoppingBag,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { DataSource, NavSection } from "@/lib/types";

interface SidebarProps {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  source: DataSource;
  tabName: string;
  orderCount: number;
  pendingCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "Dashboard" | "Database";
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, group: "Dashboard" },
  { id: "orders", label: "Orders", icon: ShoppingBag, group: "Dashboard" },
  { id: "analytics", label: "Analytics", icon: BarChart3, group: "Dashboard" },
  { id: "sync", label: "Sheet Sync", icon: Database, group: "Database" },
];

export function Sidebar({
  active,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  source,
  tabName,
  orderCount,
  pendingCount,
}: SidebarProps) {
  const isLive = source === "google-sheets";

  const renderContent = (isMobile: boolean) => {
    const isNarrow = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-card">
        {/* Brand */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border px-4",
            isNarrow ? "justify-center px-2" : "justify-between"
          )}
        >
          <button
            type="button"
            onClick={() => {
              onNavigate("overview");
              if (isMobile) onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none">
                <path
                  d="M4.5 6.5h2l1.8 8.5h8.7l2-6H8"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="9.8" cy="18.6" r="1.3" fill="#818CF8" />
                <circle cx="16.4" cy="18.6" r="1.3" fill="#818CF8" />
              </svg>
            </div>
            {!isNarrow && (
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[14px] font-semibold tracking-tight text-foreground">
                  CartPulse
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  E-Commerce Admin
                </div>
              </div>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "hidden lg:flex h-6 w-6 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                isNarrow && "absolute -right-3 top-5 z-20 rounded-full shadow-sm"
              )}
            >
              {collapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Navigation groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {(["Dashboard", "Database"] as const).map((group) => (
            <div key={group} className="space-y-1">
              {!isNarrow && (
                <div className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                  {group}
                </div>
              )}
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = active === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      if (isMobile) onCloseMobile();
                    }}
                    title={isNarrow ? item.label : undefined}
                    className={cn(
                      "group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                      isNarrow && "justify-center px-2",
                      isActive
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-accent/70 hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-indigo-600 dark:text-indigo-400"
                          : "text-muted-foreground group-hover:text-foreground"
                      )}
                    />
                    {!isNarrow && <span className="flex-1 truncate text-left">{item.label}</span>}
                    {!isNarrow && item.id === "orders" && (
                      <span className="tabular-nums rounded-md bg-background/80 px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground border border-border/70">
                        {orderCount}
                      </span>
                    )}
                    {!isNarrow && item.id === "overview" && pendingCount > 0 && (
                      <span
                        title={`${pendingCount} pending order(s)`}
                        className="tabular-nums rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400"
                      >
                        {pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Database connection card */}
        <div className="shrink-0 border-t border-border p-3">
          {isNarrow ? (
            <button
              type="button"
              onClick={() => onNavigate("sync")}
              title={isLive ? `Live Google Sheet (${tabName})` : "Sample Preview Data — Click to connect"}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background hover:bg-accent"
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  isLive ? "bg-emerald-500 animate-live-dot" : "bg-amber-500"
                )}
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onNavigate("sync");
                if (isMobile) onCloseMobile();
              }}
              className="w-full rounded-xl border border-border bg-background/70 p-3 text-left transition-colors hover:bg-accent/60"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      isLive ? "bg-emerald-500 animate-live-dot" : "bg-amber-500"
                    )}
                  />
                  <span className="truncate text-[12px] font-semibold text-foreground">
                    {isLive ? "Live Google Sheet" : "Preview Mode"}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-muted-foreground border border-border rounded px-1.5 py-0.5 bg-card">
                  {tabName}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                {isLive
                  ? "Synced with Sheets API v4 via Service Account."
                  : "Using 24-row seed CSV. Click to connect your sheet."}
              </p>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop rail */}
      <aside
        className={cn(
          "relative hidden lg:flex lg:shrink-0 lg:flex-col border-r border-border bg-card transition-[width] duration-200 ease-out sticky top-0 h-screen z-30",
          collapsed ? "w-[68px]" : "w-[244px]"
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-[264px] border-r border-border bg-card shadow-2xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
