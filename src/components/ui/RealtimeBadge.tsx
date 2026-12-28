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
    dotClass: "bg-[#1E8753] animate-pulse",
    text: "Live Sync",
    pillClass: "border-[#B6E0C9] bg-[#EAF6EF] text-[#1A6A43]",
  },
  connecting: {
    dotClass: "bg-[#B5622C] animate-pulse",
    text: "Connecting…",
    pillClass: "border-[#F1C8B4] bg-[#FCEEE7] text-[#A3471E]",
  },
  offline: {
    dotClass: "bg-[#D17B1F]",
    text: "Reconnecting",
    pillClass: "border-[#F2D8B1] bg-[#FDF4E6] text-[#9E5A14]",
  },
  unconfigured: {
    dotClass: "bg-[#8E8176]",
    text: "Sync Offline",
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
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
        config.pillClass,
        className,
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", config.dotClass)} />
      <span>{status === "live" && liveLabel ? liveLabel : config.text}</span>
    </span>
  );
}
