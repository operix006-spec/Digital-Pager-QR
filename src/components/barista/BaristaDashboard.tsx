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
  PushNotificationPreparation,
  StationOrderView,
} from "@/types/order";

interface BaristaDashboardProps {
  initialOrders: StationOrderView[];
  initialError?: string | null;
}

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

  const activeQueue = useMemo(() => {
    return orders
      .filter((order) => order.status !== "completed")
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

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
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
        pushPreparation?: PushNotificationPreparation | null;
        error?: string;
      };

      if (!response.ok || !data.order) {
        throw new Error(data.error ?? "Failed to update order status.");
      }

      const updated = data.order;
      setOrders((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );

      if (data.pushPreparation) {
        setLastPushPrepNotice(
          `Order ${formatOrderNumber(updated.orderNumber)} marked ready. ${data.pushPreparation.subscriberCount} OneSignal subscriber(s) prepared (${data.pushPreparation.note})`,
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
            <RealtimeBadge status={connectionStatus} />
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">
        {/* Queue KPI Strip */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-border-warm bg-surface p-4 shadow-card">
            <p className="text-xs font-medium text-muted">New</p>
            <p className="mt-1 font-mono text-2xl font-bold text-espresso tabular-nums">
              {counts.newCount}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-4 shadow-card">
            <p className="text-xs font-medium text-muted">Preparing</p>
            <p className="mt-1 font-mono text-2xl font-bold text-caramel tabular-nums">
              {counts.preparingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-4 shadow-card">
            <p className="text-xs font-medium text-muted">Ready for Pickup</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1A6A43] tabular-nums">
              {counts.readyCount}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-4 shadow-card">
            <p className="text-xs font-medium text-muted">Completed</p>
            <p className="mt-1 font-mono text-2xl font-bold text-charcoal tabular-nums">
              {counts.completedCount}
            </p>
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
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#F0C8C1] bg-[#FDF1EE] px-4 py-3 text-sm font-medium text-[#A23B2A]"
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
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#B6E0C9] bg-[#EAF6EF] px-4 py-3 text-xs font-medium text-[#1A6A43]">
            <span>{lastPushPrepNotice}</span>
            <button
              type="button"
              onClick={() => setLastPushPrepNotice(null)}
              className="cursor-pointer font-semibold underline"
            >
              Hide
            </button>
          </div>
        )}

        {/* Active Orders */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-espresso">
                Active Orders
              </h1>
              <p className="text-sm text-charcoal">
                Oldest orders appear first. Updates sync instantly to the
                customer&apos;s phone.
              </p>
            </div>
          </div>

          {activeQueue.length === 0 ? (
            <StatePanel
              kind="empty"
              title="All caught up at the espresso bar"
              description="New orders submitted from the Cashier station will appear here automatically."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {activeQueue.map((order) => {
                const isUpdating = pendingOrderId === order.id;

                return (
                  <Card
                    key={order.id}
                    elevated
                    className={cn(
                      "flex flex-col justify-between transition-all",
                      order.status === "ready" && "border-[#B6E0C9] bg-[#FAFEFC]",
                    )}
                  >
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="font-mono text-2xl font-bold tabular-nums">
                            {formatOrderNumber(order.orderNumber)}
                          </CardTitle>
                          <CardDescription className="mt-0.5 font-mono text-xs">
                            Placed {formatTimeShort(order.createdAt)} ·{" "}
                            {formatElapsedTime(order.createdAt)}
                          </CardDescription>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>
                    </CardHeader>

                    <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-4">
                      <OrderItemsList items={order.items} />

                      <div className="flex flex-col gap-2 pt-1">
                        {order.status === "new" && (
                          <div className="grid grid-cols-2 gap-2">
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
                              Preparing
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

                        {order.status === "ready" && (
                          <Button
                            variant="secondary"
                            size="md"
                            loading={isUpdating}
                            disabled={pendingOrderId !== null}
                            onClick={() =>
                              void handleStatusChange(order.id, "completed")
                            }
                            className="w-full"
                          >
                            <CheckCircle2
                              className="h-4 w-4 text-[#1A6A43]"
                              aria-hidden="true"
                            />
                            Complete / Picked Up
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

        {/* Completed Orders */}
        <section className="flex flex-col gap-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-espresso">
                Completed Orders
              </h2>
              <p className="text-xs text-charcoal">
                Orders already handed off to the customer.
              </p>
            </div>
            <span className="font-mono text-xs text-muted">
              {completedOrders.length}
            </span>
          </div>

          {completedOrders.length === 0 ? (
            <Card>
              <CardContent className="flex items-center gap-3 py-6 text-sm text-muted">
                <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Completed orders will appear here after pickup.</span>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {completedOrders.map((order) => (
                <Card key={order.id} className="bg-[#FAF7F2]">
                  <CardContent className="flex flex-col gap-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-base font-bold text-espresso tabular-nums">
                        {formatOrderNumber(order.orderNumber)}
                      </span>
                      <StatusBadge status={order.status} size="sm" />
                    </div>
                    <OrderItemsList items={order.items} compact />
                    <p className="font-mono text-[11px] text-muted">
                      Completed at {formatTimeShort(order.updatedAt)}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
