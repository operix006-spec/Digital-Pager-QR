import { Check } from "lucide-react";
import { CUSTOMER_PROGRESS_STEPS, ORDER_STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";

interface OrderProgressTrackerProps {
  status: OrderStatus;
  className?: string;
}

export function OrderProgressTracker({
  status,
  className,
}: OrderProgressTrackerProps) {
  const activeStep = ORDER_STATUS_META[status].stepIndex;
  const progressPercent =
    status === "new" ? 16 : status === "preparing" ? 56 : 100;
  const isDone = status === "ready" || status === "completed";

  return (
    <div className={cn("flex flex-col gap-3.5", className)}>
      <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500 ease-out",
            isDone ? "bg-[#17663F]" : "bg-[#B5622C]",
          )}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {CUSTOMER_PROGRESS_STEPS.map((step, index) => {
          const isComplete = activeStep > index || isDone;
          const isCurrent = activeStep === index && !isDone;

          return (
            <div
              key={step.status}
              className={cn(
                "flex items-center gap-1.5 sm:gap-2",
                index === 1 && "justify-center",
                index === 2 && "justify-end",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors sm:h-6 sm:w-6 sm:text-xs",
                  isComplete
                    ? "border-[#17663F] bg-[#17663F] text-white"
                    : isCurrent
                      ? "border-[#B5622C] bg-[#FBF1EA] text-[#B5622C]"
                      : "border-border-warm bg-surface text-muted",
                )}
              >
                {isComplete ? (
                  <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "text-xs font-semibold tracking-tight",
                  isComplete || isCurrent ? "text-espresso" : "text-muted",
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
