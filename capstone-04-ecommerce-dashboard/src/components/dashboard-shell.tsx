"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { KpiCards } from "./kpi-cards";
import { ChartsSection } from "./charts-section";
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

export function DashboardShell({ initialPayload }: { initialPayload: DashboardPayload }) {
  const [payload, setPayload] = React.useState<DashboardPayload>(initialPayload);
  const [activeSection, setActiveSection] = React.useState<NavSection>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [timeRange, setTimeRange] = React.useState<TimeRange>("all");
  const [ordersStatusFilter, setOrdersStatusFilter] = React.useState<OrderStatus | "All">("All");
  const [refreshing, setRefreshing] = React.useState(false);
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [bannerDismissed, setBannerDismissed] = React.useState(false);
  const [toast, setToast] = React.useState<ToastMessage | null>(null);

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

  const scopedOrders = React.useMemo(
    () => filterOrdersByRange(sortedAllOrders, timeRange),
    [sortedAllOrders, timeRange]
  );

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
    <div className="flex min-h-screen bg-background">
      <Sidebar
        active={activeSection}
        onNavigate={(section) => {
          if (section === "orders" && activeSection !== "orders") {
            setOrdersStatusFilter("All");
          }
          setActiveSection(section);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        source={payload.source}
        tabName={payload.tabName}
        orderCount={payload.orders.length}
        pendingCount={pendingTotalAll}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeSection={activeSection}
          source={payload.source}
          fetchedAt={payload.fetchedAt}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          refreshing={refreshing}
          onRefresh={refreshData}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddOrder={() => setAddModalOpen(true)}
          onNavigateSync={() => setActiveSection("sync")}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 py-5 sm:px-6 space-y-5">
          {/* Actionable Google Sheets Warning Banner (e.g., 403 Permission Denied) */}
          {payload.warning && !bannerDismissed && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/[0.07] px-4 py-3 text-[12.5px] text-amber-800 dark:text-amber-300">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Google Sheets notice: </span>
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

          {/* Subtle first-run info strip in Preview Mode on Overview */}
          {activeSection === "overview" &&
            payload.source === "preview" &&
            !payload.warning &&
            !bannerDismissed && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-[12px] text-muted-foreground shadow-card">
                <div className="flex items-center gap-2">
                  <Info className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  <span>
                    Showing <strong className="font-medium text-foreground">24 sample orders</strong>{" "}
                    from <code className="font-mono text-[11px]">data/orders-seed.csv</code>. Connect
                    your Google Sheet anytime via{" "}
                    <button
                      type="button"
                      onClick={() => setActiveSection("sync")}
                      className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Sheet Sync →
                    </button>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  aria-label="Dismiss notice"
                  className="rounded p-0.5 hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

          {activeSection === "overview" && (
            <>
              <KpiCards
                kpis={kpis}
                monthly={monthly}
                onClickPending={jumpToPendingOrders}
              />
              <ChartsSection
                monthly={monthly}
                categories={categories}
                statuses={statuses}
              />
              <OrdersTable
                orders={scopedOrders}
                mode="recent"
                tabName={payload.tabName}
                onViewAll={() => {
                  setOrdersStatusFilter("All");
                  setActiveSection("orders");
                }}
                onSelectOrder={(order) => setSelectedOrder(order)}
              />
            </>
          )}

          {activeSection === "orders" && (
            <OrdersTable
              orders={sortedAllOrders}
              mode="full"
              initialStatusFilter={ordersStatusFilter}
              tabName={payload.tabName}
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

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4 pb-2 text-[11.5px] text-muted-foreground">
            <span>
              CartPulse · Option 1: E-Commerce Sales &amp; Order Dashboard (5-Second Rule layout)
            </span>
            <span className="tabular-nums">
              Database: Google Sheets API v4 ({payload.tabName}) ·{" "}
              {payload.source === "google-sheets" ? "Live Connected" : "Preview Seed"}
            </span>
          </footer>
        </main>
      </div>

      {/* Interactive slide-over & modal */}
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
            "fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[12.5px] font-medium shadow-lg backdrop-blur-md",
            toast.tone === "success" &&
              "border-emerald-500/30 bg-card/95 text-emerald-700 dark:text-emerald-300",
            toast.tone === "info" &&
              "border-indigo-500/30 bg-card/95 text-indigo-700 dark:text-indigo-300",
            toast.tone === "error" &&
              "border-rose-500/30 bg-card/95 text-rose-700 dark:text-rose-300"
          )}
        >
          {toast.tone === "error" ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
