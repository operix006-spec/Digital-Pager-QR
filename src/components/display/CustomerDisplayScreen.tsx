"use client";

import { useCallback, useState } from "react";
import { Coffee, RefreshCw } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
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
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 pt-6">
        <BrandMark />
        <div className="flex items-center gap-2.5">
          <span className="hidden rounded-full border border-border-warm bg-surface px-3 py-1 font-mono text-xs font-medium text-charcoal sm:inline-flex">
            Station 1
          </span>
          <RealtimeBadge status={connectionStatus} liveLabel="Auto-Sync Live" />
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

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-8">
        {error ? (
          <StatePanel
            kind="error"
            title="Display temporarily offline"
            description={error}
            actionLabel="Reconnect"
            onAction={() => void refreshActiveOrder()}
            className="max-w-lg"
          />
        ) : activeOrder && qrTargetUrl ? (
          <Card elevated className="w-full max-w-xl">
            <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:px-10 sm:py-12">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <span className="rounded-full bg-subtle px-3.5 py-1 text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Order Number
                </span>
                <StatusBadge status={activeOrder.status} />
              </div>

              <p className="mt-3 font-mono text-5xl font-bold tracking-tight text-espresso tabular-nums sm:text-6xl">
                {formatOrderNumber(activeOrder.orderNumber)}
              </p>

              <div className="my-7">
                <QrCodeCanvas
                  value={qrTargetUrl}
                  size={268}
                  label={`Scan QR to track Order ${activeOrder.orderNumber}`}
                />
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
                {DISPLAY_COPY.scanPrompt}
              </h1>

              <p className="mt-2 max-w-md text-sm text-charcoal">
                Point your phone camera at the code to receive live updates while
                you relax away from the counter.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {activeOrder.items.map((item, idx) => (
                  <span
                    key={`${item.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-[#FCFBF8] px-3.5 py-1.5 text-xs font-semibold text-espresso"
                  >
                    <span className="font-mono text-caramel tabular-nums">
                      {item.quantity}×
                    </span>
                    <span>{item.name}</span>
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card elevated className="w-full max-w-xl">
            <CardContent className="flex flex-col items-center px-8 py-14 text-center">
              <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border border-border-warm bg-subtle text-caramel">
                <Coffee className="h-8 w-8" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-subtle px-3.5 py-1 font-mono text-xs font-semibold tracking-wider text-charcoal uppercase">
                Counter Standby
              </span>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
                {DISPLAY_COPY.waitingHeadline}
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-charcoal">
                {DISPLAY_COPY.waitingSubtext}
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
