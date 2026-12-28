import { Check } from "lucide-react";
import { CUSTOMER_PROGRESS_STEPS, ORDER_STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";

interface OrderProgressTrackerProps {
  status: OrderStatus;
  className?: string;
}

export function OrderProgressTracker({ status, className }: OrderProgressTrackerProps) {
  const activeStep = ORDER_STATUS_META[status].stepIndex;
  const progressPercent =
    status === "new" ? 18 : status === "preparing" ? 56 : 100;

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500 ease-out",
            status === "ready" || status === "completed"
              ? "bg-[#1A6A43]"
              : "bg-[#B5622C]",
          )}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {CUSTOMER_PROGRESS_STEPS.map((step, index) => {
          const isComplete = activeStep > index || status === "ready" || status === "completed";
          const isCurrent = activeStep === index && status !== "completed";

          return (
            <div key={step.status} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                  isComplete
                    ? "border-[#1A6A43] bg-[#1A6A43] text-white"
                    : isCurrent
                      ? "border-[#B5622C] bg-[#FBF1EA] text-[#B5622C]"
                      : "border-border-warm bg-surface text-muted",
                )}
              >
                {isComplete ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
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
