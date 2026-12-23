import * as React from "react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

export type BadgeVariant = "default" | "secondary" | "outline" | "success" | "warning" | "danger" | "indigo";

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-primary text-primary-foreground border-transparent",
  secondary: "bg-secondary text-secondary-foreground border-transparent",
  outline: "bg-transparent text-foreground border-border",
  success:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  warning:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  danger:
    "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
  indigo:
    "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 tracking-tight whitespace-nowrap transition-colors",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}

export function StatusBadge({ status, compact = false }: { status: OrderStatus; compact?: boolean }) {
  const variant: BadgeVariant =
    status === "Completed" ? "success" : status === "Pending" ? "warning" : "danger";
  const dotClass =
    status === "Completed"
      ? "bg-emerald-500"
      : status === "Pending"
        ? "bg-amber-500"
        : "bg-rose-500";

  return (
    <Badge variant={variant} className={compact ? "px-2 py-0.5 text-[10.5px]" : ""}>
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClass)} />
      {status}
    </Badge>
  );
}
