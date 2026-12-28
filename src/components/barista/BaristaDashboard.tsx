"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Coffee, Flame, RefreshCw, Sparkles } from "lucide-react";
import { StationHeader } from "@/components/layout/StationHeader";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { OrderItemsList } from "@/components/ui/OrderItemsList";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import { StatePanel } from "@/components/ui/StatePanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useStationOrders } from "@/hooks/useStationOrders";
import {
  cn,
  formatElapsedTime,
  formatOrderNumber,
  formatTimeShort,
} from "@/lib/utils";
import type {
  OrderStatus,
  PushDeliveryResult,
  StationOrderView,
} from "@/types/order";

interface BaristaDashboardProps {
  initialOrders: StationOrderView[];
  initialError?: string | null;
}

const CARD_ACCENT_STYLES: Record<OrderStatus, string> = {
  new: "border-t-[3px] border-t-[#D17B1F]",
  preparing: "border-t-[3px] border-t-[#B5622C]",
  ready:
    "border-[var(--status-ready-border)] border-t-[3px] border-t-[#17663F] bg-[#F9FCFA]",
  completed: "",
};

export function BaristaDashboard({
  initialOrders,
  initialError = null,
}: BaristaDashboardProps) {
  const {
    orders,
    setOrders,
    isRefreshing,
    error: syncError,
    refresh,
    connectionStatus,
  } = useStationOrders({ initialOrders, initialError });

  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastPushPrepNotice, setLastPushPrepNotice] = useState<string | null>(
    null,
  );

  const prepQueue = useMemo(() => {
    return orders
      .filter((order) => order.status === "new" || order.status === "preparing")
      .sort((a, b) => {
        // Show Preparing alongside New in FIFO order so active tickets always stay top-left
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
  }, [orders]);

  const readyQueue = useMemo(() => {
    return orders
      .filter((order) => order.status === "ready")
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
  }, [orders]);

  const completedOrders = useMemo(
    () => orders.filter((order) => order.status === "completed"),
    [orders],
  );

  const counts = useMemo(() => {
    let newCount = 0;
    let preparingCount = 0;
    let readyCount = 0;
    for (const order of orders) {
      if (order.status === "new") newCount += 1;
      else if (order.status === "preparing") preparingCount += 1;
      else if (order.status === "ready") readyCount += 1;
    }
    return {
      newCount,
      preparingCount,
      readyCount,
      completedCount: completedOrders.length,
    };
  }, [orders, completedOrders.length]);

  const handleStatusChange = async (
    orderId: string,
    nextStatus: OrderStatus,
  ) => {
    if (pendingOrderId) return;

    setPendingOrderId(orderId);
    setActionError(null);

    try {
      const response = await fetch("/api/orders/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status: nextStatus }),
      });

      const data = (await response.json()) as {
        order?: StationOrderView;
        pushResult?: PushDeliveryResult | null;
        error?: string;
      };

      if (!response.ok || !data.order) {
        throw new Error(data.error ?? "Failed to update order status.");
      }

      const updated = data.order;
      setOrders((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );

      if (data.pushResult) {
        setLastPushPrepNotice(
          `Order ${formatOrderNumber(updated.orderNumber)} marked ready · ${data.pushResult.note}`,
        );
      } else {
        setLastPushPrepNotice(null);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update order.",
      );
    } finally {
      setPendingOrderId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader
        activeRoute="/barista"
        rightSlot={
          <>
            <RealtimeBadge status={connectionStatus} liveLabel="Live Queue" />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refresh()}
              disabled={isRefreshing}
              aria-label="Refresh barista queue"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Sync</span>
            </Button>
          </>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-5 sm:px-6 lg:py-6">
        {/* Compact Queue Summary Bar */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-warm bg-surface px-4 py-3 shadow-card sm:px-5">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-espresso sm:text-lg">
              Barista Prep Queue
            </h1>
            <p className="text-xs text-charcoal">
              Oldest tickets appear first. Updates reach customer phones
              instantly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-new-border)] bg-[var(--status-new-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-new-ink)] tabular-nums">
              New: {counts.newCount}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-prep-border)] bg-[var(--status-prep-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-prep-ink)] tabular-nums">
              Preparing: {counts.preparingCount}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-ready-ink)] tabular-nums">
              Ready: {counts.readyCount}
            </span>
          </div>
        </section>

        {syncError && (
          <StatePanel
            kind="error"
            title="Unable to sync barista queue"
            description={syncError}
            actionLabel="Retry Sync"
            onAction={() => void refresh()}
          />
        )}

        {actionError && (
          <div
            role="alert"
            className="animate-soft-enter flex items-center justify-between gap-3 rounded-2xl border border-[#F0C8C1] bg-[#FDF1EE] px-4 py-3 text-sm font-medium text-[#A23B2A]"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="cursor-pointer text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {lastPushPrepNotice && (
          <div className="animate-soft-enter flex items-center justify-between gap-3 rounded-2xl border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-4 py-3 text-xs font-semibold text-[var(--status-ready-ink)]">
            <span>{lastPushPrepNotice}</span>
            <button
              type="button"
              onClick={() => setLastPushPrepNotice(null)}
              className="cursor-pointer underline"
            >
              Hide
            </button>
          </div>
        )}

        {/* Active Prep Queue (New & Preparing first) */}
        <section className="flex flex-col gap-4">
          {prepQueue.length === 0 ? (
            <StatePanel
              kind="empty"
              title="No drinks currently waiting to be brewed"
              description="New orders sent from the Cashier terminal will stream in here automatically."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {prepQueue.map((order) => {
                const isUpdating = pendingOrderId === order.id;

                return (
                  <Card
                    key={order.id}
                    elevated
                    className={cn(
                      "flex min-w-0 flex-col justify-between overflow-hidden transition-all duration-150",
                      CARD_ACCENT_STYLES[order.status],
                    )}
                  >
                    <CardHeader className="flex-row items-start justify-between gap-2 pb-3.5">
                      <div>
                        <CardTitle className="font-mono text-2xl font-bold tabular-nums">
                          {formatOrderNumber(order.orderNumber)}
                        </CardTitle>
                        <CardDescription className="mt-0.5 font-mono text-xs">
                          {formatTimeShort(order.createdAt)} ·{" "}
                          {formatElapsedTime(order.createdAt)}
                        </CardDescription>
                      </div>
                      <StatusBadge status={order.status} size="sm" />
                    </CardHeader>

                    <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-4">
                      <OrderItemsList items={order.items} variant="clean" />

                      <div className="mt-auto flex flex-col gap-2 pt-1">
                        {order.status === "new" && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <Button
                              variant="caramel"
                              size="md"
                              loading={isUpdating}
                              disabled={pendingOrderId !== null}
                              onClick={() =>
                                void handleStatusChange(order.id, "preparing")
                              }
                            >
                              <Flame className="h-4 w-4" aria-hidden="true" />
                              Start Preparing
                            </Button>
                            <Button
                              variant="ready"
                              size="md"
                              loading={isUpdating}
                              disabled={pendingOrderId !== null}
                              onClick={() =>
                                void handleStatusChange(order.id, "ready")
                              }
                            >
                              <Sparkles className="h-4 w-4" aria-hidden="true" />
                              Mark as Ready
                            </Button>
                          </div>
                        )}

                        {order.status === "preparing" && (
                          <Button
                            variant="ready"
                            size="lg"
                            loading={isUpdating}
                            disabled={pendingOrderId !== null}
                            onClick={() =>
                              void handleStatusChange(order.id, "ready")
                            }
                            className="w-full"
                          >
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                            Mark as Ready
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Ready for Counter Pickup */}
        {readyQueue.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight text-espresso">
                Ready for Counter Pickup
              </h2>
              <span className="font-mono text-xs font-semibold text-[#17663F] tabular-nums">
                {readyQueue.length} waiting
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {readyQueue.map((order) => {
                const isUpdating = pendingOrderId === order.id;

                return (
                  <Card
                    key={order.id}
                    className={cn(
                      "flex min-w-0 flex-col justify-between overflow-hidden transition-all duration-150",
                      CARD_ACCENT_STYLES.ready,
                    )}
                  >
                    <CardHeader className="flex-row items-start justify-between gap-2 pb-3.5">
                      <div>
                        <CardTitle className="font-mono text-2xl font-bold tabular-nums">
                          {formatOrderNumber(order.orderNumber)}
                        </CardTitle>
                        <CardDescription className="mt-0.5 font-mono text-xs">
                          Ready {formatElapsedTime(order.updatedAt)}
                        </CardDescription>
                      </div>
                      <StatusBadge status={order.status} size="sm" />
                    </CardHeader>

                    <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
                      <OrderItemsList items={order.items} variant="clean" compact />

                      <Button
                        variant="secondary"
                        size="md"
                        loading={isUpdating}
                        disabled={pendingOrderId !== null}
                        onClick={() =>
                          void handleStatusChange(order.id, "completed")
                        }
                        className="mt-auto w-full"
                      >
                        <CheckCircle2
                          className="h-4 w-4 text-[#17663F]"
                          aria-hidden="true"
                        />
                        Complete Pickup
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* Completed Orders Ledger */}
        <section className="pt-1">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Completed Orders</CardTitle>
                <CardDescription className="text-xs">
                  Orders handed off to customers.
                </CardDescription>
              </div>
              <span className="rounded-full bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-charcoal tabular-nums">
                {completedOrders.length}
              </span>
            </CardHeader>

            {completedOrders.length === 0 ? (
              <CardContent className="flex items-center gap-3 py-5 text-sm text-muted">
                <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Picked-up orders will appear here.</span>
              </CardContent>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {completedOrders.map((order) => {
                  const itemsSummary = order.items
                    .map((it) => `${it.quantity}× ${it.name}`)
                    .join(" · ");

                  return (
                    <li
                      key={order.id}
                      className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                    >
                      <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
                        <span className="font-mono text-sm font-bold text-espresso tabular-nums">
                          {formatOrderNumber(order.orderNumber)}
                        </span>
                        <p className="truncate text-sm text-charcoal">
                          {itemsSummary}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="font-mono text-xs text-muted">
                          {formatTimeShort(order.updatedAt)}
                        </span>
                        <StatusBadge status={order.status} size="sm" />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>
      </main>
    </div>
  );
}
