"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Bell,
  BellRing,
  CheckCircle2,
  Info,
  Share,
  ShieldCheck,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { OrderItemsList } from "@/components/ui/OrderItemsList";
import { OrderProgressTracker } from "@/components/ui/OrderProgressTracker";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import { StatePanel } from "@/components/ui/StatePanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useRealtimeBroadcast } from "@/hooks/useRealtimeChannel";
import { ORDER_STATUS_META } from "@/lib/constants";
import {
  detectPushDeviceContext,
  isOneSignalConfigured,
  requestOrderPushSubscription,
  syncExistingPushSubscription,
  type PushDeviceContext,
} from "@/lib/notifications/onesignal";
import {
  getOrderTrackChannel,
  ORDER_EVENT_STATUS_CHANGED,
  type OrderTrackRealtimePayload,
} from "@/lib/realtime/channels";
import { cn, formatOrderNumber, formatTimeShort } from "@/lib/utils";
import type { PublicOrderView } from "@/types/order";

export const LAST_ORDER_TOKEN_KEY = "cafe_pager_last_token";

interface CustomerOrderTrackerProps {
  initialOrder: PublicOrderView;
  token: string;
}

type PushUiState =
  | { kind: "idle" }
  | { kind: "activating" }
  | { kind: "active"; message: string }
  | { kind: "notice"; message: string };

const SERVER_DEVICE_CONTEXT: PushDeviceContext = {
  platform: "web",
  isIos: false,
  isStandalonePwa: false,
  requiresIosHomeScreen: false,
};

let cachedClientContext: PushDeviceContext | null = null;

function subscribeNoop() {
  return () => {};
}

function getClientDeviceContextSnapshot(): PushDeviceContext {
  if (!cachedClientContext) {
    cachedClientContext = detectPushDeviceContext();
  }
  return cachedClientContext;
}

function getServerDeviceContextSnapshot(): PushDeviceContext {
  return SERVER_DEVICE_CONTEXT;
}

function playReadyChime(audioCtx: AudioContext | null) {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const notes = [880, 1174.66]; // Warm A5 -> D6 chime
    notes.forEach((freq, index) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + index * 0.16);
      gain.gain.setValueAtTime(0.001, now + index * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, now + index * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.16 + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + index * 0.16);
      osc.stop(now + index * 0.16 + 0.48);
    });
  } catch {
    // Ignore audio restrictions if browser blocked playback
  }
}

export function CustomerOrderTracker({
  initialOrder,
  token,
}: CustomerOrderTrackerProps) {
  const [order, setOrder] = useState<PublicOrderView>(initialOrder);
  const [tokenErrorState, setTokenErrorState] = useState<
    "expired" | "invalid" | null
  >(null);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);
  const [pushState, setPushState] = useState<PushUiState>({ kind: "idle" });
  const [chimeEnabled, setChimeEnabled] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const prevStatusRef = useRef(initialOrder.status);

  const deviceContext = useSyncExternalStore(
    subscribeNoop,
    getClientDeviceContextSnapshot,
    getServerDeviceContextSnapshot,
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(LAST_ORDER_TOKEN_KEY, token);
    } catch {
      // Ignore storage failures in private browsing modes
    }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    void syncExistingPushSubscription(token).then((result) => {
      if (cancelled || !result?.ok) return;
      setPushState({
        kind: "active",
        message: "Push notifications are active for this order.",
      });
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (
      prevStatusRef.current !== "ready" &&
      order.status === "ready" &&
      chimeEnabled
    ) {
      playReadyChime(audioCtxRef.current);
    }
    prevStatusRef.current = order.status;
  }, [order.status, chimeEnabled]);

  const refreshOrder = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/orders/track/${encodeURIComponent(token)}`,
        { cache: "no-store" },
      );

      if (response.status === 410) {
        setTokenErrorState("expired");
        return;
      }

      if (response.status === 404) {
        setTokenErrorState("invalid");
        return;
      }

      const data = (await response.json()) as {
        order?: PublicOrderView;
        error?: string;
      };

      if (!response.ok || !data.order) {
        throw new Error(data.error ?? "Unable to refresh order status.");
      }

      setOrder(data.order);
      setSyncWarning(null);
    } catch (err) {
      setSyncWarning(
        err instanceof Error
          ? err.message
          : "Temporarily unable to verify latest status.",
      );
    }
  }, [token]);

  const connectionStatus = useRealtimeBroadcast<OrderTrackRealtimePayload>({
    topic: getOrderTrackChannel(token),
    event: ORDER_EVENT_STATUS_CHANGED,
    onMessage: (payload) => {
      if (payload?.status) {
        setOrder((prev) => ({
          ...prev,
          status: payload.status,
          updatedAt: payload.updatedAt || prev.updatedAt,
        }));
      }
      void refreshOrder();
    },
    onResume: () => {
      void refreshOrder();
    },
  });

  const handleEnablePush = async () => {
    setPushState({ kind: "activating" });
    const result = await requestOrderPushSubscription(token);
    if (result.ok) {
      setPushState({
        kind: "active",
        message: "Push notifications are active for this order.",
      });
    } else {
      setPushState({
        kind: "notice",
        message: result.message,
      });
    }
  };

  const handleToggleChime = () => {
    if (!chimeEnabled && typeof window !== "undefined") {
      try {
        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextCtor && !audioCtxRef.current) {
          audioCtxRef.current = new AudioContextCtor();
        }
        if (audioCtxRef.current?.state === "suspended") {
          void audioCtxRef.current.resume();
        }
      } catch {
        // Ignore if Web Audio API unavailable
      }
    }
    setChimeEnabled((prev) => !prev);
  };

  if (tokenErrorState === "expired") {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-6">
          <BrandMark />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
          <StatePanel
            kind="error"
            title="This order link has expired"
            description={`Order ${formatOrderNumber(order.orderNumber)} tracking link has expired. Please check with the pickup counter for assistance.`}
          />
        </main>
      </div>
    );
  }

  if (tokenErrorState === "invalid") {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-6">
          <BrandMark />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
          <StatePanel
            kind="error"
            title="Order link not found"
            description="We could not verify this QR code. Please scan the code on the counter display again."
          />
        </main>
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.status];
  const isReady = order.status === "ready";
  const isCompleted = order.status === "completed";
  const oneSignalEnabled = isOneSignalConfigured();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-5 pt-6">
        <BrandMark />
        <RealtimeBadge status={connectionStatus} liveLabel="Live Tracking" />
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 py-6">
        {syncWarning && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F2D8B1] bg-[#FDF4E6] px-3.5 py-2.5 text-xs font-medium text-[#9E5A14]">
            <span>{syncWarning}</span>
            <button
              type="button"
              onClick={() => void refreshOrder()}
              className="cursor-pointer font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <Card
          elevated
          className={cn(
            "overflow-hidden transition-colors duration-300",
            isReady && "border-[#8AC9A6]",
          )}
        >
          <CardHeader
            className={cn(
              "transition-colors duration-300",
              isReady ? "bg-[#EAF6EF]" : "bg-[#FCF9F4]",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                  Your Order
                </p>
                <CardTitle className="mt-1 font-mono text-4xl font-bold tabular-nums">
                  {formatOrderNumber(order.orderNumber)}
                </CardTitle>
              </div>
              <StatusBadge status={order.status} />
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-6">
            <OrderProgressTracker status={order.status} />

            <div
              className={cn(
                "rounded-2xl border p-4 transition-colors duration-300",
                isReady
                  ? "border-[#B6E0C9] bg-[#EAF6EF]"
                  : "border-[#F1EAE0] bg-[#FAF7F2]",
              )}
            >
              <div className="flex items-start gap-3">
                {isReady && (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#1A6A43]"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <p
                    className={cn(
                      "text-base font-semibold",
                      isReady ? "text-[#145536]" : "text-espresso",
                    )}
                  >
                    {meta.customerHeadline}
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-sm leading-relaxed",
                      isReady ? "text-[#1D6B44]" : "text-charcoal",
                    )}
                  >
                    {meta.customerSubtext}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">
                Order Summary
              </h2>
              <OrderItemsList items={order.items} />
            </div>

            {!isReady && !isCompleted && (
              <div className="flex flex-col gap-3 pt-1">
                {deviceContext.requiresIosHomeScreen ? (
                  <div className="flex flex-col gap-3 rounded-2xl border border-[#E8D7C5] bg-[#FDF8F2] p-4">
                    <div className="flex items-start gap-2.5">
                      <Smartphone
                        className="mt-0.5 h-4 w-4 shrink-0 text-caramel"
                        aria-hidden="true"
                      />
                      <div className="text-xs leading-relaxed text-charcoal">
                        <p className="font-semibold text-espresso">
                          Live screen updates are active right here
                        </p>
                        <p className="mt-1">
                          Keep this Safari page open with zero setup. Want
                          iPhone lock-screen alerts? Tap{" "}
                          <span className="inline-flex items-center gap-0.5 font-semibold text-espresso">
                            Share <Share className="h-3 w-3" aria-hidden="true" />
                          </span>{" "}
                          → <strong>Add to Home Screen</strong>, then open Cafe
                          Pager.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : pushState.kind === "active" ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-[#B6E0C9] bg-[#EAF6EF] px-4 py-3.5 text-sm font-semibold text-[#1A6A43]">
                    <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{pushState.message}</span>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    loading={pushState.kind === "activating"}
                    disabled={!oneSignalEnabled}
                    onClick={() => void handleEnablePush()}
                    className="w-full"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    Notify Me When Ready
                  </Button>
                )}

                {pushState.kind === "notice" && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#E8D7C5] bg-[#FDF8F2] p-3 text-xs leading-relaxed text-charcoal">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-caramel"
                      aria-hidden="true"
                    />
                    <span>{pushState.message}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleToggleChime}
                  className={cn(
                    "inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors",
                    chimeEnabled
                      ? "border-[#C98556] bg-[#FDF8F2] text-caramel"
                      : "border-border-warm bg-surface text-charcoal hover:bg-subtle",
                  )}
                >
                  {chimeEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      On-screen ready chime enabled
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                      Play chime on this screen when ready (optional)
                    </>
                  )}
                </button>
              </div>
            )}

            <p className="flex items-center justify-center gap-1.5 border-t border-[#F1EAE0] pt-4 text-center text-xs text-muted">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-caramel"
                aria-hidden="true"
              />
              <span>
                Read-only order pass · Updated {formatTimeShort(order.updatedAt)}
              </span>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
