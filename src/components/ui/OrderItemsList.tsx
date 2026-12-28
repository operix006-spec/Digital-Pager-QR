import { cn } from "@/lib/utils";
import type { OrderItem } from "@/types/order";

interface OrderItemsListProps {
  items: ReadonlyArray<OrderItem>;
  variant?: "clean" | "boxed";
  compact?: boolean;
  className?: string;
}

export function OrderItemsList({
  items,
  variant = "clean",
  compact = false,
  className,
}: OrderItemsListProps) {
  if (variant === "boxed") {
    return (
      <ul
        className={cn(
          "flex flex-col",
          compact ? "gap-1.5" : "gap-2",
          className,
        )}
      >
        {items.map((item, idx) => (
          <li
            key={`${item.name}-${idx}`}
            className={cn(
              "flex items-center justify-between rounded-xl border border-border-subtle bg-surface-tinted",
              compact ? "px-3 py-2 text-sm" : "px-3.5 py-2.5 text-sm",
            )}
          >
            <span className="flex items-center gap-2.5 font-medium text-espresso">
              <span className="inline-flex min-w-7 items-center justify-center rounded-md bg-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-espresso tabular-nums">
                {item.quantity}×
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

  return (
    <ul
      className={cn(
        "divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface-tinted",
        className,
      )}
    >
      {items.map((item, idx) => (
        <li
          key={`${item.name}-${idx}`}
          className={cn(
            "flex items-center justify-between gap-3",
            compact ? "px-3.5 py-2 text-sm" : "px-4 py-2.5 text-sm",
          )}
        >
          <span className="flex items-center gap-3 font-medium text-espresso">
            <span className="inline-flex min-w-6 items-center justify-center rounded-md bg-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-espresso tabular-nums">
              {item.quantity}×
            </span>
            <span>{item.name}</span>
          </span>
          {item.note && <span className="text-xs text-muted">{item.note}</span>}
        </li>
      ))}
    </ul>
  );
}
