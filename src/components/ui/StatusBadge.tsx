import { CheckCircle2, Clock, Flame, Sparkles } from "lucide-react";
import { ORDER_STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";

interface StatusBadgeProps {
  status: OrderStatus;
  size?: "sm" | "md";
  className?: string;
}

const STATUS_STYLE_MAP: Record<OrderStatus, string> = {
  new: "border-[var(--status-new-border)] bg-[var(--status-new-bg)] text-[var(--status-new-ink)]",
  preparing:
    "border-[var(--status-prep-border)] bg-[var(--status-prep-bg)] text-[var(--status-prep-ink)]",
  ready:
    "border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] text-[var(--status-ready-ink)]",
  completed:
    "border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-ink)]",
};

const DOT_STYLE_MAP: Record<OrderStatus, string> = {
  new: "bg-[#D17B1F]",
  preparing: "bg-[#B5622C] animate-pulse",
  ready: "bg-[#17663F] animate-pulse",
  completed: "bg-[#8C8075]",
};

function renderStatusIcon(status: OrderStatus) {
  switch (status) {
    case "new":
      return <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case "preparing":
      return <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case "ready":
      return <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case "completed":
      return <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
}

export function StatusBadge({
  status,
  size = "md",
  className,
}: StatusBadgeProps) {
  const meta = ORDER_STATUS_META[status];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold tracking-tight whitespace-nowrap",
        size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        STATUS_STYLE_MAP[status],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT_STYLE_MAP[status])} />
      {renderStatusIcon(status)}
      <span>{meta.label}</span>
    </span>
  );
}
