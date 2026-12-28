"use client";

import { useCallback, useState } from "react";
import { Coffee, RefreshCw, Smartphone } from "lucide-react";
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
      return "Scan to follow live progress on your phone.";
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

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-7 sm:px-8">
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
            className="animate-soft-enter grid w-full max-w-4xl overflow-hidden rounded-3xl border border-border-warm bg-surface shadow-elevated md:grid-cols-[1fr_1.05fr]"
          >
            {/* Left Espresso Order Panel */}
            <div className="flex flex-col justify-between gap-8 bg-[#1C1512] p-7 text-[#FAF6EF] sm:p-10">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold tracking-[0.16em] text-[#E6AE82] uppercase">
                    Active Order
                  </span>
                  <StatusBadge status={activeOrder.status} />
                </div>

                <p className="mt-4 font-mono text-6xl font-bold tracking-tight text-white tabular-nums sm:text-7xl">
                  {formatOrderNumber(activeOrder.orderNumber)}
                </p>

                <p className="mt-4 text-lg font-medium leading-snug text-[#EAE0D5] sm:text-xl">
                  {getDisplaySupportCopy(activeOrder.status)}
                </p>
              </div>

              <div className="border-t border-white/15 pt-5">
                <p className="text-[11px] font-semibold tracking-[0.12em] text-[#B8ABA0] uppercase">
                  Order Items
                </p>
                <ul className="mt-2.5 flex flex-col gap-2">
                  {activeOrder.items.map((item, idx) => (
                    <li
                      key={`${item.name}-${idx}`}
                      className="flex items-center gap-3 text-base font-medium text-white"
                    >
                      <span className="inline-flex min-w-7 items-center justify-center rounded-md bg-white/12 px-1.5 py-0.5 font-mono text-xs font-bold text-[#E6AE82] tabular-nums">
                        {item.quantity}×
                      </span>
                      <span>{item.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Illuminated Porcelain QR Stage */}
            <div className="flex flex-col items-center justify-center bg-white px-6 py-9 text-center sm:px-10 sm:py-12">
              <div className="flex w-full justify-center">
                <QrCodeCanvas
                  value={qrTargetUrl}
                  size={272}
                  label={`Scan QR to track Order ${activeOrder.orderNumber}`}
                  className="border-border-subtle bg-white p-3 shadow-card"
                />
              </div>

              <h1 className="mt-6 text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
                {DISPLAY_COPY.scanPrompt}
              </h1>

              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-charcoal">
                <Smartphone
                  className="h-4 w-4 shrink-0 text-caramel"
                  aria-hidden="true"
                />
                <span>Point your phone camera — no app required</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="animate-soft-enter flex w-full max-w-lg flex-col items-center overflow-hidden rounded-3xl border border-border-warm bg-surface text-center shadow-elevated">
            <div className="flex w-full flex-col items-center bg-[#1C1512] px-8 py-9 text-white">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#E6AE82]">
                <Coffee className="h-7 w-7" aria-hidden="true" />
              </span>
              <span className="mt-4 text-[11px] font-semibold tracking-[0.16em] text-[#E6AE82] uppercase">
                Counter Standby
              </span>
            </div>
            <div className="px-8 py-9">
              <h1 className="text-2xl font-bold tracking-tight text-espresso">
                {DISPLAY_COPY.waitingHeadline}
              </h1>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-charcoal">
                {DISPLAY_COPY.waitingSubtext}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
