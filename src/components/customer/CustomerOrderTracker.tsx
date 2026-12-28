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
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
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
    const notes = [880, 1174.66];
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
    // Ignore audio playback errors if browser blocks sound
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
      // Ignore storage errors in private browsing
    }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    void syncExistingPushSubscription(token).then((result) => {
      if (cancelled || !result?.ok) return;
      setPushState({
        kind: "active",
        message: "Notifications enabled for this order.",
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
        message: "Notifications enabled for this order.",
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
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-5">
          <BrandMark />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
          <StatePanel
            kind="error"
            title="Order link expired"
            description={`Order ${formatOrderNumber(order.orderNumber)} tracking link has expired. Please check with the barista at the pickup counter.`}
          />
        </main>
      </div>
    );
  }

  if (tokenErrorState === "invalid") {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-5">
          <BrandMark />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-8">
          <StatePanel
            kind="error"
            title="Order link not found"
            description="We could not verify this QR code. Please scan the active code on the counter display."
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
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-4 pt-5 sm:px-5">
        <BrandMark />
        <RealtimeBadge status={connectionStatus} liveLabel="Live" />
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-5 sm:px-5 sm:py-6">
        {syncWarning && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--status-new-border)] bg-[var(--status-new-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-new-ink)]">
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
            "overflow-hidden rounded-3xl transition-all duration-300",
            isReady && "border-[var(--status-ready-border)]",
          )}
        >
          {/* Digital Coffee Pass Header */}
          {isReady ? (
            <div className="animate-soft-enter flex flex-col items-center bg-[#16653E] px-6 py-8 text-center text-white">
              <div className="relative mb-4 flex h-16 w-16 items-center justify-center">
                <span
                  className="animate-ready-halo absolute inset-0 rounded-full bg-white/30"
                  aria-hidden="true"
                />
                <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#16653E] shadow-sm">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </span>
              </div>

              <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-semibold text-white tabular-nums">
                Order {formatOrderNumber(order.orderNumber)}
              </span>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {meta.customerHeadline}
              </h1>
              <p className="mt-1.5 text-sm font-medium text-[#D9F2E3] sm:text-base">
                {meta.customerSubtext}
              </p>
            </div>
          ) : (
            <div className="bg-[#1C1512] px-5 py-6 text-[#FAF6EF] sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E6AE82] uppercase">
                    Digital Order Pass
                  </p>
                  <h1 className="mt-1 font-mono text-5xl font-bold tracking-tight text-white tabular-nums">
                    {formatOrderNumber(order.orderNumber)}
                  </h1>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="mt-5 rounded-2xl border border-white/10 bg-white/7 px-4 py-3.5">
                <p className="text-base font-semibold text-white">
                  {meta.customerHeadline}
                </p>
                <p className="mt-0.5 text-sm text-[#CFC4B8]">
                  {meta.customerSubtext}
                </p>
              </div>
            </div>
          )}

          {/* Perforated Ticket Divider */}
          <div className="relative flex items-center bg-surface">
            <span
              className="h-5 w-2.5 rounded-r-full border-y border-r border-border-warm bg-canvas"
              aria-hidden="true"
            />
            <div className="mx-2 flex-1 border-t border-dashed border-border-warm" />
            <span
              className="h-5 w-2.5 rounded-l-full border-y border-l border-border-warm bg-canvas"
              aria-hidden="true"
            />
          </div>

          <CardContent className="flex flex-col gap-5 pt-4 sm:px-6 sm:pb-6">
            {/* Progress Bar */}
            <OrderProgressTracker status={order.status} />

            {/* Order Items */}
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-semibold tracking-[0.1em] text-muted uppercase">
                Your Items
              </p>
              <OrderItemsList items={order.items} variant="clean" compact />
            </div>

            {/* Notification Activation */}
            {!isReady && !isCompleted && (
              <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
                {deviceContext.requiresIosHomeScreen ? (
                  <div className="flex items-start gap-3 rounded-2xl bg-[#FDF7F2] p-4 border border-[#F0DEC9]">
                    <Smartphone
                      className="mt-0.5 h-4 w-4 shrink-0 text-caramel"
                      aria-hidden="true"
                    />
                    <div className="text-xs leading-relaxed text-charcoal">
                      <p className="font-semibold text-espresso">
                        Live status is active on this page
                      </p>
                      <p className="mt-1">
                        For iPhone lock-screen alerts, tap{" "}
                        <span className="inline-flex items-center gap-0.5 font-semibold text-espresso">
                          Share <Share className="h-3 w-3" aria-hidden="true" />
                        </span>{" "}
                        then <strong>Add to Home Screen</strong>.
                      </p>
                    </div>
                  </div>
                ) : pushState.kind === "active" ? (
                  <div className="animate-soft-enter flex items-center gap-3 rounded-2xl border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-4 py-3.5 text-sm font-semibold text-[var(--status-ready-ink)]">
                    <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{pushState.message}</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Button
                      variant="caramel"
                      size="lg"
                      loading={pushState.kind === "activating"}
                      disabled={!oneSignalEnabled}
                      onClick={() => void handleEnablePush()}
                      className="w-full"
                    >
                      <Bell className="h-4 w-4" aria-hidden="true" />
                      Notify Me When Ready
                    </Button>
                    <p className="text-center text-[11px] text-muted">
                      Get an instant alert on your phone when your order is
                      ready.
                    </p>
                  </div>
                )}

                {pushState.kind === "notice" && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#FDF7F2] p-3 text-xs leading-relaxed text-charcoal">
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
                    "inline-flex cursor-pointer items-center justify-center gap-1.5 self-center rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                    chimeEnabled
                      ? "bg-[#FDF7F2] text-caramel"
                      : "text-muted hover:bg-subtle hover:text-espresso",
                  )}
                >
                  {chimeEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      On-screen ready chime on
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                      Enable on-screen sound chime
                    </>
                  )}
                </button>
              </div>
            )}

            <p className="text-center text-[11px] text-muted">
              Updated {formatTimeShort(order.updatedAt)} · Cafe Pager
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
