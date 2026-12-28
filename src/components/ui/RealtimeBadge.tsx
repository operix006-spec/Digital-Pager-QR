"use client";

import type { RealtimeConnectionStatus } from "@/hooks/useRealtimeChannel";
import { cn } from "@/lib/utils";

interface RealtimeBadgeProps {
  status: RealtimeConnectionStatus;
  liveLabel?: string;
  className?: string;
}

const BADGE_MAP: Record<
  RealtimeConnectionStatus,
  { dotClass: string; text: string; pillClass: string }
> = {
  live: {
    dotClass: "bg-[#17663F] animate-pulse",
    text: "Live",
    pillClass:
      "border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] text-[var(--status-ready-ink)]",
  },
  connecting: {
    dotClass: "bg-[#B5622C] animate-pulse",
    text: "Connecting",
    pillClass:
      "border-[var(--status-prep-border)] bg-[var(--status-prep-bg)] text-[var(--status-prep-ink)]",
  },
  offline: {
    dotClass: "bg-[#D17B1F]",
    text: "Reconnecting",
    pillClass:
      "border-[var(--status-new-border)] bg-[var(--status-new-bg)] text-[var(--status-new-ink)]",
  },
  unconfigured: {
    dotClass: "bg-[#8C8075]",
    text: "Offline",
    pillClass: "border-border-warm bg-subtle text-charcoal",
  },
};

export function RealtimeBadge({
  status,
  liveLabel,
  className,
}: RealtimeBadgeProps) {
  const config = BADGE_MAP[status];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap",
        config.pillClass,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dotClass)} />
      <span>{status === "live" && liveLabel ? liveLabel : config.text}</span>
    </span>
  );
}
