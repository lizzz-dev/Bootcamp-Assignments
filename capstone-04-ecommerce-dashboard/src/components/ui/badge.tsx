import * as React from "react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "outline"
  | "success"
  | "warning"
  | "danger"
  | "indigo";

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-primary text-primary-foreground border-transparent",
  secondary: "bg-secondary text-secondary-foreground border-transparent",
  outline: "bg-transparent text-foreground border-border",
  success:
    "bg-transparent border-green-700/25 text-green-700 dark:border-green-300/25 dark:text-green-300",
  warning:
    "bg-transparent border-amber-700/30 text-amber-700 dark:border-amber-300/30 dark:text-amber-300",
  danger:
    "bg-transparent border-destructive/30 text-destructive",
  indigo:
    "bg-muted text-foreground border-border",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap transition-colors",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}

// Matches next-shadcn-admin-dashboard ecommerce PaymentBadge / FulfillmentBadge style
export function StatusBadge({ status, compact = false }: { status: OrderStatus; compact?: boolean }) {
  const variant: BadgeVariant =
    status === "Completed" ? "success" : status === "Pending" ? "warning" : "danger";

  return (
    <Badge variant={variant} className={compact ? "px-1.5 py-0.5 text-[10.5px]" : ""}>
      <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />
      {status}
    </Badge>
  );
}
