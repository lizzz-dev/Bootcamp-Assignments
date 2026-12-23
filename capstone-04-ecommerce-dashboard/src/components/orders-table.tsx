"use client";

import * as React from "react";
import {
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Search,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { StatusBadge } from "./ui/badge";
import {
  buildCsvContent,
  cn,
  formatCurrency,
  formatDate,
  triggerCsvDownload,
} from "@/lib/utils";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";

interface OrdersTableProps {
  orders: Order[];
  mode: "recent" | "full";
  initialStatusFilter?: OrderStatus | "All";
  onViewAll?: () => void;
  onOpenAddOrder?: () => void;
  onSelectOrder: (order: Order) => void;
  onUpdateStatus?: (orderId: string, status: OrderStatus) => Promise<void>;
  tabName?: string;
}

type SortKey = "orderDate" | "amountUsd" | "orderId" | "customerName" | "status";

export function OrdersTable({
  orders,
  mode,
  initialStatusFilter = "All",
  onViewAll,
  onOpenAddOrder,
  onSelectOrder,
  onUpdateStatus,
  tabName = "Orders",
}: OrdersTableProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<OrderStatus | "All">(initialStatusFilter);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("All");
  const [sortKey, setSortKey] = React.useState<SortKey>("orderDate");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");
  const [page, setPage] = React.useState(1);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const pageSize = 10;

  React.useEffect(() => {
    setStatusFilter(initialStatusFilter);
    setPage(1);
  }, [initialStatusFilter]);

  const categories = React.useMemo(
    () => Array.from(new Set(orders.map((o) => o.category))).sort(),
    [orders]
  );

  const statusCounts = React.useMemo(() => {
    const counts: Record<string, number> = {
      All: orders.length,
      Completed: 0,
      Pending: 0,
      Cancelled: 0,
    };
    for (const o of orders) counts[o.status] = (counts[o.status] ?? 0) + 1;
    return counts;
  }, [orders]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (statusFilter !== "All" && o.status !== statusFilter) return false;
      if (mode === "full" && categoryFilter !== "All" && o.category !== categoryFilter) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customerName} ${o.productName} ${o.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "amountUsd") {
        cmp = a.amountUsd - b.amountUsd;
      } else if (sortKey === "orderId") {
        cmp = a.orderId.localeCompare(b.orderId, undefined, { numeric: true });
      } else if (sortKey === "orderDate") {
        cmp = a.orderDate.localeCompare(b.orderDate);
        if (cmp === 0) cmp = a.orderId.localeCompare(b.orderId, undefined, { numeric: true });
      } else {
        cmp = a[sortKey].localeCompare(b[sortKey]);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return mode === "recent" ? sorted.slice(0, 5) : sorted;
  }, [orders, mode, search, statusFilter, categoryFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const displayed =
    mode === "recent" ? filtered : filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "amountUsd" || key === "orderDate" ? "desc" : "asc");
    }
  };

  const handleQuickStatus = async (orderId: string, nextStatus: OrderStatus) => {
    if (!onUpdateStatus) return;
    setUpdatingId(orderId);
    try {
      await onUpdateStatus(orderId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvContent(mode === "recent" ? orders : filtered);
    triggerCsvDownload(`orders-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  return (
    <Card className="min-w-0 overflow-hidden xl:col-span-12">
      {/* Studio Admin header */}
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div>
          <CardTitle className="text-muted-foreground text-sm font-normal">
            {mode === "recent" ? "Recent Orders" : "All Orders"}
          </CardTitle>
          <CardDescription className="mt-1 text-foreground text-xl leading-none tracking-tight tabular-nums">
            {mode === "recent"
              ? `${displayed.length} latest records`
              : `${filtered.length} matching orders`}
          </CardDescription>
        </div>

        <div className="flex items-center gap-1.5">
          {mode === "recent" && onViewAll && (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={onViewAll}
              title="Open full orders ledger"
              aria-label="Open full orders ledger"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            variant="outline"
            size="icon-sm"
            onClick={handleExportCsv}
            title="Download CSV"
            aria-label="Download orders CSV"
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
          {onOpenAddOrder && (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={onOpenAddOrder}
              title="Add new order"
              aria-label="Add new order"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 px-0 pb-0">
        {/* Studio Admin ToggleGroup toolbar */}
        <div className="flex flex-col gap-2.5 px-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1 self-start">
            {(["All", ...ORDER_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs transition-all",
                  statusFilter === st
                    ? "border-border bg-background text-foreground shadow-sm font-medium"
                    : "border-transparent text-foreground/60 hover:text-foreground"
                )}
              >
                {st}
                <span className="ml-1.5 tabular-nums text-[10.5px] text-muted-foreground">
                  {statusCounts[st] ?? 0}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === "full" && (
              <>
                <div className="relative flex-1 sm:w-56 sm:flex-none">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search ID, customer…"
                    className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by category"
                  className="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                >
                  <option value="All">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </>
            )}

            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => toggleSort("orderDate")}
              title="Toggle sort by date"
              aria-label="Toggle sort by date"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Hairline table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13.5px]">
            <thead className="border-t border-border">
              <tr className="h-11 text-[13px] text-foreground">
                <th className="px-5 font-normal">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("orderId")}
                      className="inline-flex items-center gap-1 hover:opacity-75"
                    >
                      Order <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                    </button>
                  ) : (
                    "Order"
                  )}
                </th>
                <th className="px-4 font-normal">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("customerName")}
                      className="inline-flex items-center gap-1 hover:opacity-75"
                    >
                      Customer <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                    </button>
                  ) : (
                    "Customer"
                  )}
                </th>
                <th className="px-4 font-normal">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className="inline-flex items-center gap-1 hover:opacity-75"
                    >
                      Status <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                    </button>
                  ) : (
                    "Status"
                  )}
                </th>
                <th className="px-4 font-normal text-right">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("amountUsd")}
                      className="inline-flex items-center justify-end gap-1 hover:opacity-75"
                    >
                      Total <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                    </button>
                  ) : (
                    "Total"
                  )}
                </th>
                <th className="px-5 font-normal text-right">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("orderDate")}
                      className="inline-flex items-center justify-end gap-1 hover:opacity-75"
                    >
                      Date <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                    </button>
                  ) : (
                    "Date"
                  )}
                </th>
              </tr>
            </thead>
            <tbody>
              {displayed.length === 0 ? (
                <tr className="border-t border-border/60">
                  <td colSpan={5} className="h-24 px-5 text-center text-xs text-muted-foreground">
                    No orders found.
                  </td>
                </tr>
              ) : (
                displayed.map((order) => (
                  <tr
                    key={order.orderId}
                    onClick={() => onSelectOrder(order)}
                    className="cursor-pointer border-t border-border/60 transition-colors hover:bg-muted/40"
                  >
                    <td className="px-5 py-3">
                      <div className="font-mono text-[12.5px] font-medium leading-none text-foreground">
                        {order.orderId}
                      </div>
                      <div className="mt-1 truncate max-w-[230px] text-[11.5px] text-muted-foreground">
                        {order.productName}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">
                      {order.customerName}
                    </td>
                    <td
                      className="px-4 py-3 whitespace-nowrap"
                      onClick={(e) => {
                        if (mode === "full" && onUpdateStatus) e.stopPropagation();
                      }}
                    >
                      {mode === "full" && onUpdateStatus ? (
                        <select
                          aria-label={`Change status for ${order.orderId}`}
                          value={order.status}
                          disabled={updatingId === order.orderId}
                          onChange={(e) =>
                            handleQuickStatus(order.orderId, e.target.value as OrderStatus)
                          }
                          className={cn(
                            "h-6 cursor-pointer rounded-full border bg-transparent px-2 text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-ring/40",
                            order.status === "Completed" &&
                              "border-green-700/25 text-green-700 dark:border-green-300/25 dark:text-green-300",
                            order.status === "Pending" &&
                              "border-amber-700/30 text-amber-700 dark:border-amber-300/30 dark:text-amber-300",
                            order.status === "Cancelled" &&
                              "border-destructive/30 text-destructive"
                          )}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st} className="bg-popover text-popover-foreground">
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge status={order.status} />
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-medium text-foreground tabular-nums">
                      {formatCurrency(order.amountUsd, 2)}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap text-[12.5px] text-muted-foreground tabular-nums">
                      {formatDate(order.orderDate)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-border/60 px-5 py-3 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {mode === "recent"
              ? `Viewing ${displayed.length} out of ${orders.length} orders`
              : `Viewing ${displayed.length} out of ${filtered.length} orders`}
          </span>

          {mode === "recent" && onViewAll ? (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
            >
              View all orders
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            filtered.length > pageSize && (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="h-7 px-2"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <span className="px-1.5 tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="h-7 px-2"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
}
