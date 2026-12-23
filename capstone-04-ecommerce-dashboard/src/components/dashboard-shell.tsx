"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { KpiStrip } from "./kpi-strip";
import { EcommerceInsights } from "./ecommerce-insights";
import { OrdersTable } from "./orders-table";
import { AnalyticsView } from "./analytics-view";
import { SheetSyncView } from "./sheet-sync-view";
import { OrderDetailDrawer } from "./order-detail-drawer";
import { AddOrderModal } from "./add-order-modal";
import {
  computeCategoryStats,
  computeKpis,
  computeMonthlySeries,
  computeNextOrderId,
  computeStatusStats,
  computeTopProducts,
  filterOrdersByRange,
  sortOrdersByRecency,
} from "@/lib/analytics";
import { cn } from "@/lib/utils";
import type {
  DashboardPayload,
  NavSection,
  Order,
  OrderStatus,
  TimeRange,
} from "@/lib/types";

interface ToastMessage {
  id: number;
  tone: "success" | "info" | "error";
  text: string;
}

const PAGE_HEADINGS: Record<NavSection, string> = {
  overview: "Store Overview",
  orders: "Orders",
  analytics: "Analytics",
  sync: "Sheet Sync",
};

function formatHeadingDate(): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export function DashboardShell({ initialPayload }: { initialPayload: DashboardPayload }) {
  const [payload, setPayload] = React.useState<DashboardPayload>(initialPayload);
  const [activeSection, setActiveSection] = React.useState<NavSection>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [timeRange, setTimeRange] = React.useState<TimeRange>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("All");
  const [ordersStatusFilter, setOrdersStatusFilter] = React.useState<OrderStatus | "All">("All");
  const [refreshing, setRefreshing] = React.useState(false);
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [bannerDismissed, setBannerDismissed] = React.useState(false);
  const [toast, setToast] = React.useState<ToastMessage | null>(null);
  const [headingDate, setHeadingDate] = React.useState<string>("");

  React.useEffect(() => {
    setHeadingDate(formatHeadingDate());
  }, []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOrdersStatusFilter("All");
        setActiveSection("orders");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showToast = React.useCallback((text: string, tone: ToastMessage["tone"] = "success") => {
    const id = Date.now();
    setToast({ id, tone, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  }, []);

  const refreshData = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/orders?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch latest orders");
      const next = (await res.json()) as DashboardPayload;
      setPayload(next);
      setBannerDismissed(false);
      showToast(
        next.source === "google-sheets"
          ? `Synced ${next.orders.length} live rows from Google Sheets`
          : `Refreshed ${next.orders.length} preview records`,
        next.warning ? "info" : "success"
      );
    } catch {
      showToast("Refresh failed. Check server connection.", "error");
    } finally {
      setRefreshing(false);
    }
  }, [showToast]);

  const sortedAllOrders = React.useMemo(
    () => sortOrdersByRecency(payload.orders),
    [payload.orders]
  );

  const allCategories = React.useMemo(
    () => Array.from(new Set(payload.orders.map((o) => o.category))).sort(),
    [payload.orders]
  );

  const scopedOrders = React.useMemo(() => {
    const ranged = filterOrdersByRange(sortedAllOrders, timeRange);
    if (categoryFilter === "All") return ranged;
    return ranged.filter((o) => o.category === categoryFilter);
  }, [sortedAllOrders, timeRange, categoryFilter]);

  const kpis = React.useMemo(() => computeKpis(scopedOrders), [scopedOrders]);
  const monthly = React.useMemo(() => computeMonthlySeries(scopedOrders), [scopedOrders]);
  const categories = React.useMemo(() => computeCategoryStats(scopedOrders), [scopedOrders]);
  const statuses = React.useMemo(() => computeStatusStats(scopedOrders), [scopedOrders]);
  const topProducts = React.useMemo(() => computeTopProducts(scopedOrders), [scopedOrders]);
  const pendingTotalAll = React.useMemo(
    () => payload.orders.filter((o) => o.status === "Pending").length,
    [payload.orders]
  );
  const nextOrderId = React.useMemo(() => computeNextOrderId(payload.orders), [payload.orders]);

  const handleCreateOrder = async (newOrder: Omit<Order, "rowNumber">) => {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newOrder),
    });
    const data = (await res.json()) as { source?: string; order?: Order; error?: string };
    if (!res.ok || !data.order) {
      throw new Error(data.error ?? "Failed to create order");
    }
    setPayload((prev) => ({
      ...prev,
      orders: [data.order!, ...prev.orders],
      fetchedAt: new Date().toISOString(),
    }));
    showToast(
      data.source === "google-sheets"
        ? `Order ${data.order.orderId} appended to Google Sheet`
        : `Order ${data.order.orderId} added to preview session`,
      data.source === "google-sheets" ? "success" : "info"
    );
  };

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    const data = (await res.json()) as { source?: string; error?: string };
    if (!res.ok) {
      showToast(data.error ?? "Unable to update status", "error");
      return;
    }

    setPayload((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.orderId === orderId ? { ...o, status } : o)),
      fetchedAt: new Date().toISOString(),
    }));
    setSelectedOrder((curr) => (curr?.orderId === orderId ? { ...curr, status } : curr));
    showToast(
      data.source === "google-sheets"
        ? `${orderId} marked ${status} in Google Sheet`
        : `${orderId} marked ${status} (preview session)`,
      data.source === "google-sheets" ? "success" : "info"
    );
  };

  const jumpToPendingOrders = () => {
    setOrdersStatusFilter("Pending");
    setActiveSection("orders");
  };

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-sidebar">
      <Sidebar
        active={activeSection}
        onNavigate={(section) => {
          if (section === "orders" && activeSection !== "orders") {
            setOrdersStatusFilter("All");
          }
          setActiveSection(section);
        }}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        source={payload.source}
        tabName={payload.tabName}
        orderCount={payload.orders.length}
        pendingCount={pendingTotalAll}
      />

      {/* Signature Studio Admin floating SidebarInset panel */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip bg-background lg:m-2 lg:ml-0 lg:rounded-xl lg:border lg:border-border lg:shadow-sm">
        <Header
          source={payload.source}
          fetchedAt={payload.fetchedAt}
          refreshing={refreshing}
          onRefresh={refreshData}
          onToggleDesktopSidebar={() => setSidebarCollapsed((c) => !c)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddOrder={() => setAddModalOpen(true)}
          onOpenSearch={() => {
            setOrdersStatusFilter("All");
            setActiveSection("orders");
          }}
          onNavigateSync={() => setActiveSection("sync")}
        />

        <main className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-1 flex-col gap-4 p-4 md:p-6">
          {/* Page heading row (matches ecommerce/page.tsx) */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-1">
              <h1 className="text-[28px] md:text-3xl font-normal leading-none tracking-tight text-foreground">
                {PAGE_HEADINGS[activeSection]}
              </h1>
              <p className="text-sm text-muted-foreground">
                {headingDate || "Sales and order ledger"}
              </p>
            </div>

            {(activeSection === "overview" || activeSection === "analytics") && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter timeframe"
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value as TimeRange)}
                  className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground shadow-card focus:outline-none focus:ring-2 focus:ring-ring/40"
                >
                  <option value="all">All Time</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>

                <select
                  aria-label="Filter category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground shadow-card focus:outline-none focus:ring-2 focus:ring-ring/40"
                >
                  <option value="All">All Categories</option>
                  {allCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Actionable Google Sheets warning banner */}
          {payload.warning && !bannerDismissed && (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-amber-700/30 bg-amber-500/10 px-4 py-2.5 text-[12.5px] text-amber-800 dark:text-amber-300">
              <div className="flex min-w-0 items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="min-w-0 break-words">
                  <span className="font-medium">Google Sheets notice: </span>
                  {payload.warning}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss warning"
                className="rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Overview: exact ecommerce/page.tsx 12-col rhythm */}
          {activeSection === "overview" && (
            <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-12">
              <KpiStrip
                kpis={kpis}
                monthly={monthly}
                onClickPending={jumpToPendingOrders}
                onOpenAnalytics={() => setActiveSection("analytics")}
              />
              <EcommerceInsights
                monthly={monthly}
                categories={categories}
                statuses={statuses}
                topProducts={topProducts}
                kpis={kpis}
                source={payload.source}
                tabName={payload.tabName}
                orderCount={payload.orders.length}
                onOpenAnalytics={() => setActiveSection("analytics")}
                onOpenSync={() => setActiveSection("sync")}
              />
              <OrdersTable
                orders={scopedOrders}
                mode="recent"
                tabName={payload.tabName}
                onViewAll={() => {
                  setOrdersStatusFilter("All");
                  setActiveSection("orders");
                }}
                onOpenAddOrder={() => setAddModalOpen(true)}
                onSelectOrder={(order) => setSelectedOrder(order)}
              />
            </div>
          )}

          {activeSection === "orders" && (
            <OrdersTable
              orders={sortedAllOrders}
              mode="full"
              initialStatusFilter={ordersStatusFilter}
              tabName={payload.tabName}
              onOpenAddOrder={() => setAddModalOpen(true)}
              onSelectOrder={(order) => setSelectedOrder(order)}
              onUpdateStatus={handleUpdateStatus}
            />
          )}

          {activeSection === "analytics" && (
            <AnalyticsView
              kpis={kpis}
              categories={categories}
              monthly={monthly}
              topProducts={topProducts}
            />
          )}

          {activeSection === "sync" && (
            <SheetSyncView orders={sortedAllOrders} onAfterTest={refreshData} />
          )}

          <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4 text-[11.5px] text-muted-foreground">
            <span>Store Admin</span>
            <span className="tabular-nums">
              {payload.tabName} tab · {payload.source === "google-sheets" ? "Google Sheets API v4" : "Preview CSV"}
            </span>
          </footer>
        </main>
      </div>

      {/* Drawers & Modals */}
      <OrderDetailDrawer
        order={selectedOrder}
        source={payload.source}
        onClose={() => setSelectedOrder(null)}
        onUpdateStatus={handleUpdateStatus}
      />

      <AddOrderModal
        open={addModalOpen}
        suggestedOrderId={nextOrderId}
        source={payload.source}
        onClose={() => setAddModalOpen(false)}
        onCreateOrder={handleCreateOrder}
      />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border bg-popover px-3.5 py-2.5 text-[12.5px] font-medium text-popover-foreground shadow-lg",
            toast.tone === "success" && "border-green-700/30 text-green-700 dark:text-green-300",
            toast.tone === "error" && "border-destructive/40 text-destructive"
          )}
        >
          {toast.tone === "error" ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : toast.tone === "info" ? (
            <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
