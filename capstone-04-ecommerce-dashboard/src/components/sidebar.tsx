"use client";

import * as React from "react";
import {
  BarChart3,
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
  group: "Store" | "Data";
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, group: "Store" },
  { id: "orders", label: "Orders", icon: ShoppingBag, group: "Store" },
  { id: "analytics", label: "Analytics", icon: BarChart3, group: "Store" },
  { id: "sync", label: "Sheet Sync", icon: Database, group: "Data" },
];

export function Sidebar({
  active,
  onNavigate,
  collapsed,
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
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
        {/* Brand */}
        <div
          className={cn(
            "flex h-14 shrink-0 items-center px-3",
            isNarrow ? "justify-center px-2" : "justify-between"
          )}
        >
          <button
            type="button"
            onClick={() => {
              onNavigate("overview");
              if (isMobile) onCloseMobile();
            }}
            className="flex items-center gap-2.5 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-sidebar-accent focus:outline-none"
          >
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-sidebar-primary text-sidebar-primary-foreground">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                <path
                  d="M4.5 6.5h2l1.8 8.5h8.7l2-6H8"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="9.8" cy="18.6" r="1.4" fill="currentColor" />
                <circle cx="16.4" cy="18.6" r="1.4" fill="currentColor" />
              </svg>
            </div>
            {!isNarrow && (
              <span className="truncate text-[14px] font-semibold tracking-tight">
                Store Admin
              </span>
            )}
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-5">
          {(["Store", "Data"] as const).map((group) => (
            <div key={group} className="space-y-0.5">
              {!isNarrow && (
                <div className="px-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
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
                      "flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13.5px] transition-colors",
                      isNarrow && "justify-center px-2 py-2",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isNarrow && (
                      <span className="flex-1 truncate text-left">{item.label}</span>
                    )}
                    {!isNarrow && item.id === "orders" && (
                      <span className="tabular-nums text-[11px] text-muted-foreground">
                        {orderCount}
                      </span>
                    )}
                    {!isNarrow && item.id === "overview" && pendingCount > 0 && (
                      <span
                        title={`${pendingCount} pending orders`}
                        className="tabular-nums text-[11px] font-medium text-amber-700 dark:text-amber-300"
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

        {/* Minimal footer row (no duplicate status card bloat) */}
        <div className="shrink-0 border-t border-sidebar-border px-3 py-3">
          {isNarrow ? (
            <button
              type="button"
              onClick={() => onNavigate("sync")}
              title={isLive ? `Google Sheets (${tabName})` : "Preview CSV"}
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            >
              <Database className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[12px] font-medium text-sidebar-foreground">
                  Store Owner
                </div>
                <div className="truncate font-mono text-[10.5px] text-muted-foreground">
                  {tabName} sheet
                </div>
              </div>
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  isLive ? "bg-green-600 dark:bg-green-400" : "bg-amber-500"
                )}
                title={isLive ? "Connected to Google Sheets" : "Preview Mode"}
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={cn(
          "hidden lg:flex lg:shrink-0 lg:flex-col transition-[width] duration-200 ease-out sticky top-0 h-screen z-30",
          collapsed ? "w-[60px]" : "w-[220px] xl:w-[236px]"
        )}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-[252px] border-r border-sidebar-border bg-sidebar shadow-lg">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
