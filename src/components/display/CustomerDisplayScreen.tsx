"use client";

import { useCallback, useState } from "react";
import { Coffee, RefreshCw } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { QrCodeCanvas } from "@/components/ui/QrCodeCanvas";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import { StatePanel } from "@/components/ui/StatePanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useBrowserOrigin } from "@/hooks/useBrowserOrigin";
import { useRealtimeBroadcast } from "@/hooks/useRealtimeChannel";
import { DISPLAY_COPY } from "@/lib/constants";
import {
  STATION_COUNTER_CHANNEL,
  STATION_EVENT_ORDERS_CHANGED,
  type StationRealtimePayload,
} from "@/lib/realtime/channels";
import { buildOrderTrackUrl, formatOrderNumber } from "@/lib/utils";
import type { StationOrderView } from "@/types/order";

interface CustomerDisplayScreenProps {
  initialOrder: StationOrderView | null;
  initialError?: string | null;
}

function getDisplaySupportCopy(status: StationOrderView["status"]): string {
  switch (status) {
    case "new":
      return "Follow your order live from your phone.";
    case "preparing":
      return "Your order is almost ready.";
    case "ready":
      return "Your order is ready! Please collect it from the counter.";
    case "completed":
      return "Thank you for visiting.";
  }
}

export function CustomerDisplayScreen({
  initialOrder,
  initialError = null,
}: CustomerDisplayScreenProps) {
  const [activeOrder, setActiveOrder] = useState<StationOrderView | null>(
    initialOrder,
  );
  const [error, setError] = useState<string | null>(initialError);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const browserOrigin = useBrowserOrigin();

  const refreshActiveOrder = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/display/active", {
        cache: "no-store",
      });
      const data = (await response.json()) as {
        order?: StationOrderView | null;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load display order.");
      }

      setActiveOrder(data.order ?? null);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error syncing customer display.",
      );
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const connectionStatus = useRealtimeBroadcast<StationRealtimePayload>({
    topic: STATION_COUNTER_CHANNEL,
    event: STATION_EVENT_ORDERS_CHANGED,
    onMessage: () => {
      void refreshActiveOrder();
    },
    onResume: () => {
      void refreshActiveOrder();
    },
  });

  const qrTargetUrl = activeOrder?.token
    ? buildOrderTrackUrl(activeOrder.token, browserOrigin)
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-6">
        <BrandMark />
        <div className="flex items-center gap-2">
          <RealtimeBadge status={connectionStatus} liveLabel="Auto-Sync" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void refreshActiveOrder()}
            disabled={isRefreshing}
            aria-label="Refresh customer display"
            className="h-8 w-8 rounded-full p-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8">
        {error ? (
          <StatePanel
            kind="error"
            title="Display temporarily offline"
            description={error}
            actionLabel="Reconnect"
            onAction={() => void refreshActiveOrder()}
            className="max-w-md"
          />
        ) : activeOrder && qrTargetUrl ? (
          <div
            key={activeOrder.id}
            className="animate-soft-enter flex w-full max-w-xl flex-col items-center rounded-3xl border border-border-warm bg-surface px-6 py-9 text-center shadow-elevated sm:px-12 sm:py-12"
          >
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold tracking-[0.12em] text-muted uppercase">
                Order
              </span>
              <StatusBadge status={activeOrder.status} />
            </div>

            <p className="mt-2 font-mono text-6xl font-bold tracking-tight text-espresso tabular-nums sm:text-7xl">
              {formatOrderNumber(activeOrder.orderNumber)}
            </p>

            <div className="my-7 flex w-full justify-center sm:my-8">
              <QrCodeCanvas
                value={qrTargetUrl}
                size={272}
                label={`Scan QR to track Order ${activeOrder.orderNumber}`}
              />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
              {DISPLAY_COPY.scanPrompt}
            </h1>

            <p className="mt-2 text-base font-medium text-charcoal sm:text-lg">
              {getDisplaySupportCopy(activeOrder.status)}
            </p>

            <p className="mt-5 border-t border-border-subtle pt-4 text-xs font-medium tracking-wide text-muted sm:text-sm">
              {activeOrder.items
                .map((item) => `${item.quantity}× ${item.name}`)
                .join("  ·  ")}
            </p>
          </div>
        ) : (
          <div className="animate-soft-enter flex w-full max-w-lg flex-col items-center rounded-3xl border border-border-warm bg-surface px-8 py-14 text-center shadow-card">
            <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border-warm bg-subtle text-caramel">
              <Coffee className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
              {DISPLAY_COPY.waitingHeadline}
            </h1>
            <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-charcoal">
              {DISPLAY_COPY.waitingSubtext}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
