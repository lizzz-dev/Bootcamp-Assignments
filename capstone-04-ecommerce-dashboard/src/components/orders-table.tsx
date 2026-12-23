"use client";

import * as React from "react";
import {
  ArrowRight,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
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
  getInitials,
  triggerCsvDownload,
} from "@/lib/utils";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";

interface OrdersTableProps {
  orders: Order[];
  mode: "recent" | "full";
  initialStatusFilter?: OrderStatus | "All";
  onViewAll?: () => void;
  onSelectOrder: (order: Order) => void;
  onUpdateStatus?: (orderId: string, status: OrderStatus) => Promise<void>;
  tabName?: string;
}

type SortKey = "orderDate" | "amountUsd" | "orderId" | "customerName" | "status";

const AVATAR_TONES = [
  "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "bg-violet-500/10 text-violet-700 dark:text-violet-300",
];

function avatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function OrdersTable({
  orders,
  mode,
  initialStatusFilter = "All",
  onViewAll,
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

  const categories = React.useMemo(() => {
    return Array.from(new Set(orders.map((o) => o.category))).sort();
  }, [orders]);

  const statusCounts = React.useMemo(() => {
    const counts: Record<string, number> = { All: orders.length, Completed: 0, Pending: 0, Cancelled: 0 };
    for (const o of orders) counts[o.status] = (counts[o.status] ?? 0) + 1;
    return counts;
  }, [orders]);

  const filtered = React.useMemo(() => {
    if (mode === "recent") return orders.slice(0, 5);

    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (statusFilter !== "All" && o.status !== statusFilter) return false;
      if (categoryFilter !== "All" && o.category !== categoryFilter) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customerName} ${o.productName} ${o.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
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
    const csv = buildCsvContent(filtered);
    triggerCsvDownload(`ecommerce-orders-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>{mode === "recent" ? "Recent Orders" : "All Orders"}</CardTitle>
          <CardDescription className="mt-0.5">
            {mode === "recent"
              ? `Showing the 5 most recent records from the ${tabName} tab · Click a row to inspect`
              : `${filtered.length} matching order${filtered.length === 1 ? "" : "s"} out of ${orders.length} total`}
          </CardDescription>
        </div>

        {mode === "recent" && onViewAll ? (
          <Button variant="outline" size="sm" onClick={onViewAll} className="self-start sm:self-auto">
            View all {orders.length} orders
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        )}
      </CardHeader>

      {mode === "full" && (
        <div className="flex flex-col gap-3 border-b border-border/70 bg-background/50 px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-0.5 self-start">
            {(["All", ...ORDER_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-all",
                  statusFilter === st
                    ? "bg-secondary text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {st}
                <span className="tabular-nums text-[10.5px] text-muted-foreground">
                  {statusCounts[st] ?? 0}
                </span>
              </button>
            ))}
          </div>

          {/* Search & Category filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, customer, product…"
                className="h-8 w-full rounded-lg border border-input bg-card pl-8 pr-3 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="h-8 rounded-lg border border-input bg-card px-2.5 text-[12.5px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-border/70 bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("orderId")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Order ID <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    "Order ID"
                  )}
                </th>
                <th className="px-4 py-3">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("customerName")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Customer <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    "Customer"
                  )}
                </th>
                <th className="px-4 py-3">Product &amp; Category</th>
                <th className="px-4 py-3 text-right">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("amountUsd")}
                      className="inline-flex items-center justify-end gap-1 hover:text-foreground"
                    >
                      Amount <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    "Amount"
                  )}
                </th>
                <th className="px-4 py-3">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Status <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    "Status"
                  )}
                </th>
                <th className="px-5 py-3 text-right">
                  {mode === "full" ? (
                    <button
                      type="button"
                      onClick={() => toggleSort("orderDate")}
                      className="inline-flex items-center justify-end gap-1 hover:text-foreground"
                    >
                      Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    "Order Date"
                  )}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {displayed.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-xs text-muted-foreground">
                    No matching orders found. Adjust filters or click &ldquo;New Order&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                displayed.map((order) => (
                  <tr
                    key={order.orderId}
                    onClick={() => onSelectOrder(order)}
                    className="group cursor-pointer transition-colors hover:bg-accent/45"
                  >
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-[12px] font-medium text-foreground">
                        {order.orderId}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold",
                            avatarTone(order.customerName)
                          )}
                        >
                          {getInitials(order.customerName)}
                        </span>
                        <span className="font-medium text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {order.customerName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-foreground leading-snug">
                        {order.productName}
                      </div>
                      <div className="text-[11px] text-muted-foreground">{order.category}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap font-semibold text-foreground tabular-nums">
                      {formatCurrency(order.amountUsd, 2)}
                    </td>
                    <td
                      className="px-4 py-3.5 whitespace-nowrap"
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
                            "h-7 cursor-pointer rounded-full border px-2.5 text-[11.5px] font-medium focus:outline-none focus:ring-2 focus:ring-ring/40",
                            order.status === "Completed" &&
                              "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                            order.status === "Pending" &&
                              "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                            order.status === "Cancelled" &&
                              "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                          )}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st} className="bg-card text-foreground">
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge status={order.status} />
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap text-[12px] text-muted-foreground tabular-nums">
                      {formatDate(order.orderDate)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {mode === "full" && filtered.length > pageSize && (
          <div className="flex items-center justify-between border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Page {safePage} of {totalPages} · Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
