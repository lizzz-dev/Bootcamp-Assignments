"use client";

import * as React from "react";
import { Menu, PanelLeft, Plus, RefreshCw, Search } from "lucide-react";
import { Button } from "./ui/button";
import { ThemeToggle } from "./ui/theme-toggle";
import { ThemePresetPopover } from "./ui/theme-controls";
import { cn, formatTimestamp } from "@/lib/utils";
import type { DataSource } from "@/lib/types";

interface HeaderProps {
  source: DataSource;
  fetchedAt: string;
  refreshing: boolean;
  onRefresh: () => void;
  onToggleDesktopSidebar: () => void;
  onOpenMobileMenu: () => void;
  onOpenAddOrder: () => void;
  onOpenSearch: () => void;
  onNavigateSync: () => void;
}

export function Header({
  source,
  fetchedAt,
  refreshing,
  onRefresh,
  onToggleDesktopSidebar,
  onOpenMobileMenu,
  onOpenAddOrder,
  onOpenSearch,
  onNavigateSync,
}: HeaderProps) {
  const isLive = source === "google-sheets";

  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-4 lg:rounded-t-xl lg:px-6">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          aria-label="Toggle sidebar"
          className="hidden h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground lg:inline-flex -ml-1"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <span className="h-4 w-px bg-border" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex h-7 items-center gap-2 rounded-md px-2 text-[12.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Search orders…</span>
          <kbd className="hidden md:inline-flex h-4 items-center rounded border border-border bg-muted px-1 font-mono text-[10px] text-muted-foreground">
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onNavigateSync}
          title={`Last synced ${formatTimestamp(fetchedAt)}`}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isLive ? "bg-green-600 dark:bg-green-400" : "bg-amber-500"
            )}
          />
          <span>{isLive ? "Live Sheet" : "Preview"}</span>
        </button>

        <ThemePresetPopover />
        <ThemeToggle />

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onRefresh}
          disabled={refreshing}
          title={`Refresh from Google Sheets (synced ${formatTimestamp(fetchedAt)})`}
          aria-label="Refresh data"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
        </Button>

        <span className="mx-0.5 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

        <Button size="sm" onClick={onOpenAddOrder} className="h-7 px-2.5 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Order</span>
        </Button>
      </div>
    </header>
  );
}
