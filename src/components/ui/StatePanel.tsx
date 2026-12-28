import { AlertTriangle, Coffee, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

type StateKind = "loading" | "empty" | "error";

interface StatePanelProps {
  kind: StateKind;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function StatePanel({
  kind,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: StatePanelProps) {
  return (
    <Card className={cn("w-full", className)}>
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div
          className={cn(
            "mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border",
            kind === "error"
              ? "border-[#F0C8C1] bg-[#FDF1EE] text-[#A23B2A]"
              : "border-border-warm bg-subtle text-caramel",
          )}
        >
          {kind === "loading" && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {kind === "empty" && <Coffee className="h-5 w-5" aria-hidden="true" />}
          {kind === "error" && <AlertTriangle className="h-5 w-5" aria-hidden="true" />}
        </div>
        <h3 className="text-base font-semibold text-espresso">{title}</h3>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-charcoal">
          {description}
        </p>
        {actionLabel && onAction && (
          <Button variant="secondary" size="sm" onClick={onAction} className="mt-5">
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
