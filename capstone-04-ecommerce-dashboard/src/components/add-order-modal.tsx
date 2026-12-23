"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import { ORDER_CATEGORIES, ORDER_STATUSES, type DataSource, type Order, type OrderStatus } from "@/lib/types";

interface AddOrderModalProps {
  open: boolean;
  suggestedOrderId: string;
  source: DataSource;
  onClose: () => void;
  onCreateOrder: (order: Omit<Order, "rowNumber">) => Promise<void>;
}

export function AddOrderModal({
  open,
  suggestedOrderId,
  source,
  onClose,
  onCreateOrder,
}: AddOrderModalProps) {
  const [orderId, setOrderId] = React.useState(suggestedOrderId);
  const [customerName, setCustomerName] = React.useState("");
  const [productName, setProductName] = React.useState("");
  const [category, setCategory] = React.useState<string>(ORDER_CATEGORIES[0]);
  const [amountUsd, setAmountUsd] = React.useState("");
  const [status, setStatus] = React.useState<OrderStatus>("Pending");
  const [orderDate, setOrderDate] = React.useState("2026-12-23");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setOrderId(suggestedOrderId);
      setCustomerName("");
      setProductName("");
      setCategory(ORDER_CATEGORIES[0]);
      setAmountUsd("");
      setStatus("Pending");
      setOrderDate(new Date().toISOString().slice(0, 10));
      setError(null);
    }
  }, [open, suggestedOrderId]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountUsd);
    if (!orderId.trim() || !customerName.trim() || !productName.trim()) {
      setError("Please fill in Order ID, Customer Name, and Product Name.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Amount (USD) must be greater than 0.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onCreateOrder({
        orderId: orderId.trim(),
        customerName: customerName.trim(),
        productName: productName.trim(),
        category,
        amountUsd: numericAmount,
        status,
        orderDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add order.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-order-title"
        className="animate-modal-in relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 id="add-order-title" className="text-[15px] font-semibold text-foreground">
              Add New Order
            </h2>
            <p className="text-[11.5px] text-muted-foreground">
              {source === "google-sheets"
                ? "Appends a new row directly to your Google Sheet Orders tab."
                : "Adds to preview session — connect Google Sheets in Sheet Sync to persist."}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close modal">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-[12px] font-medium text-foreground">Order ID</span>
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className={`${inputClass} font-mono`}
                required
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-[12px] font-medium text-foreground">Order Date</span>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className={`${inputClass} tabular-nums`}
                required
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-medium text-foreground">Customer Name</span>
            <input
              type="text"
              placeholder="e.g. Ayesha Malik"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className={inputClass}
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-medium text-foreground">Product Name</span>
            <input
              type="text"
              placeholder="e.g. Mechanical Keyboard Pro"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className={inputClass}
              required
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="space-y-1.5">
              <span className="text-[12px] font-medium text-foreground">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {ORDER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-[12px] font-medium text-foreground">Amount (USD)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="149.00"
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
                className={`${inputClass} tabular-nums`}
                required
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-[12px] font-medium text-foreground">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className={inputClass}
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-700 dark:text-rose-400">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : source === "google-sheets" ? "Save to Sheet" : "Add to Preview"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
