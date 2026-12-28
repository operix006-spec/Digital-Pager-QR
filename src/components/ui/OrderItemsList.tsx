import { cn } from "@/lib/utils";
import type { OrderItem } from "@/types/order";

interface OrderItemsListProps {
  items: ReadonlyArray<OrderItem>;
  compact?: boolean;
  className?: string;
}

export function OrderItemsList({
  items,
  compact = false,
  className,
}: OrderItemsListProps) {
  return (
    <ul className={cn("flex flex-col", compact ? "gap-1.5" : "gap-2.5", className)}>
      {items.map((item, idx) => (
        <li
          key={`${item.name}-${idx}`}
          className={cn(
            "flex items-center justify-between rounded-xl border border-[#F1EAE0] bg-[#FCFBF8]",
            compact ? "px-3 py-2 text-sm" : "px-3.5 py-2.5 text-sm",
          )}
        >
          <span className="flex items-center gap-2.5 font-medium text-espresso">
            <span className="inline-flex min-w-7 items-center justify-center rounded-lg bg-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-espresso tabular-nums">
              {item.quantity} ×
            </span>
            <span>{item.name}</span>
          </span>
          {item.note && (
            <span className="text-xs text-muted">{item.note}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
