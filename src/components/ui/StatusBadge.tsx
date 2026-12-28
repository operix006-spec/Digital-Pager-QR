import { CheckCircle2, Clock, Coffee, Sparkles } from "lucide-react";
import { ORDER_STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";

interface StatusBadgeProps {
  status: OrderStatus;
  size?: "sm" | "md";
  className?: string;
}

const STATUS_STYLE_MAP: Record<OrderStatus, string> = {
  new: "border-[#F2D8B1] bg-[#FDF4E6] text-[#9E5A14]",
  preparing: "border-[#F1C8B4] bg-[#FCEEE7] text-[#A3471E]",
  ready: "border-[#B6E0C9] bg-[#EAF6EF] text-[#1A6A43]",
  completed: "border-[#DFD7CC] bg-[#F1EDE7] text-[#685E55]",
};

const DOT_STYLE_MAP: Record<OrderStatus, string> = {
  new: "bg-[#D17B1F]",
  preparing: "bg-[#B5622C] animate-pulse",
  ready: "bg-[#1E8753] animate-pulse",
  completed: "bg-[#8E8176]",
};

function renderStatusIcon(status: OrderStatus) {
  switch (status) {
    case "new":
      return <Clock className="h-3.5 w-3.5" aria-hidden="true" />;
    case "preparing":
      return <Coffee className="h-3.5 w-3.5" aria-hidden="true" />;
    case "ready":
      return <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />;
    case "completed":
      return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export function StatusBadge({ status, size = "md", className }: StatusBadgeProps) {
  const meta = ORDER_STATUS_META[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-tight",
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-xs",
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
