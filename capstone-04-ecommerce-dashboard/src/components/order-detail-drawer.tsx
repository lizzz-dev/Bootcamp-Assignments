"use client";

import * as React from "react";
import { Calendar, Package, Tag, User, X } from "lucide-react";
import { StatusBadge } from "./ui/badge";
import { Button } from "./ui/button";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { ORDER_STATUSES, type DataSource, type Order, type OrderStatus } from "@/lib/types";

interface OrderDetailDrawerProps {
  order: Order | null;
  source: DataSource;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

export function OrderDetailDrawer({
  order,
  source,
  onClose,
  onUpdateStatus,
}: OrderDetailDrawerProps) {
  const [updating, setUpdating] = React.useState(false);

  React.useEffect(() => {
    if (!order) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [order, onClose]);

  if (!order) return null;

  const handleStatusChange = async (status: OrderStatus) => {
    if (status === order.status) return;
    setUpdating(true);
    try {
      await onUpdateStatus(order.orderId, status);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Order details for ${order.orderId}`}
        className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <div className="font-mono text-sm font-medium text-foreground">
              {order.orderId}
            </div>
            <p className="text-xs text-muted-foreground">Order record inspector</p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close drawer">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="rounded-xl border border-border bg-muted/30 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Order Amount</span>
              <StatusBadge status={order.status} />
            </div>
            <div className="mt-2 text-3xl font-normal tracking-tight text-foreground tabular-nums">
              {formatCurrency(order.amountUsd, 2)}
            </div>
            <p className="mt-1.5 text-[11.5px] text-muted-foreground">
              {order.status === "Completed"
                ? "Included in Total Revenue KPI."
                : order.status === "Pending"
                  ? "Awaiting fulfillment · Counted in Pending Orders Alert."
                  : "Excluded from Total Revenue KPI."}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-muted-foreground">Record Fields</div>
            <div className="divide-y divide-border/70 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-3 px-4 py-3">
                <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-muted-foreground">Customer</div>
                  <div className="truncate text-[13px] font-medium text-foreground mt-0.5">
                    {order.customerName}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-3">
                <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-muted-foreground">Product</div>
                  <div className="truncate text-[13px] font-medium text-foreground mt-0.5">
                    {order.productName}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-3">
                <Tag className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-muted-foreground">Category</div>
                  <div className="text-[13px] font-medium text-foreground mt-0.5">
                    {order.category}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-3">
                <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-muted-foreground">Order Date</div>
                  <div className="text-[13px] font-medium text-foreground tabular-nums mt-0.5">
                    {formatDate(order.orderDate)} ({order.orderDate})
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-muted-foreground">
              Update Fulfillment Status
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ORDER_STATUSES.map((st) => {
                const active = order.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusChange(st)}
                    className={cn(
                      "rounded-md border px-2.5 py-2 text-xs font-medium transition-colors",
                      active && st === "Completed" &&
                        "border-green-700/40 bg-green-500/10 text-green-700 dark:border-green-300/40 dark:text-green-300",
                      active && st === "Pending" &&
                        "border-amber-700/40 bg-amber-500/10 text-amber-700 dark:border-amber-300/40 dark:text-amber-300",
                      active && st === "Cancelled" &&
                        "border-destructive/40 bg-destructive/10 text-destructive",
                      !active &&
                        "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {source === "google-sheets"
                ? "Updates are written directly to the Orders tab in your live Google Sheet."
                : "Running in Preview mode — status changes persist for this session."}
            </p>
          </div>
        </div>

        <div className="border-t border-border px-6 py-3.5 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
