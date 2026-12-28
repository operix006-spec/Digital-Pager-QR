"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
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
import { QrCodeCanvas } from "@/components/ui/QrCodeCanvas";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import { StatePanel } from "@/components/ui/StatePanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useBrowserOrigin } from "@/hooks/useBrowserOrigin";
import { useStationOrders } from "@/hooks/useStationOrders";
import { CAFE_MENU, SAMPLE_DEMO_ORDER } from "@/lib/constants";
import {
  buildOrderTrackUrl,
  cn,
  formatElapsedTime,
  formatOrderNumber,
} from "@/lib/utils";
import type { OrderItem, StationOrderView } from "@/types/order";

interface CashierConsoleProps {
  initialOrders: StationOrderView[];
  initialError?: string | null;
}

const MENU_CATEGORIES = [
  "All",
  "Cold Coffee",
  "Signature",
  "Espresso",
  "Pastry",
] as const;

type MenuCategoryFilter = (typeof MENU_CATEGORIES)[number];

export function CashierConsole({
  initialOrders,
  initialError = null,
}: CashierConsoleProps) {
  const {
    orders,
    setOrders,
    isRefreshing,
    error: syncError,
    refresh,
    connectionStatus,
  } = useStationOrders({ initialOrders, initialError });

  const browserOrigin = useBrowserOrigin();

  const [selectedCategory, setSelectedCategory] =
    useState<MenuCategoryFilter>("All");
  const [draftItems, setDraftItems] = useState<OrderItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(
    null,
  );
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const filteredMenu = useMemo(() => {
    if (selectedCategory === "All") return CAFE_MENU;
    return CAFE_MENU.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const draftQuantities = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of draftItems) {
      map.set(item.name, item.quantity);
    }
    return map;
  }, [draftItems]);

  const totalItemsCount = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.quantity, 0),
    [draftItems],
  );

  const activeIssuedOrder = useMemo(() => {
    if (highlightedOrderId) {
      const matched = orders.find((o) => o.id === highlightedOrderId);
      if (matched) return matched;
    }
    return orders.find((o) => o.status !== "completed") ?? orders[0] ?? null;
  }, [orders, highlightedOrderId]);

  const addItem = (itemName: string) => {
    setSubmitError(null);
    setDraftItems((prev) => {
      const existing = prev.find((entry) => entry.name === itemName);
      if (existing) {
        return prev.map((entry) =>
          entry.name === itemName
            ? { ...entry, quantity: Math.min(20, entry.quantity + 1) }
            : entry,
        );
      }
      return [...prev, { name: itemName, quantity: 1 }];
    });
  };

  const adjustQuantity = (itemName: string, delta: number) => {
    setSubmitError(null);
    setDraftItems((prev) =>
      prev
        .map((entry) =>
          entry.name === itemName
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const loadSamplePreset = () => {
    setSubmitError(null);
    setDraftItems(SAMPLE_DEMO_ORDER.items.map((item) => ({ ...item })));
  };

  const handleCreateOrder = async () => {
    if (draftItems.length === 0 || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: draftItems }),
      });

      const data = (await response.json()) as {
        order?: StationOrderView;
        error?: string;
      };

      if (!response.ok || !data.order) {
        throw new Error(data.error ?? "Could not create order.");
      }

      const created = data.order;
      setOrders((prev) => [
        created,
        ...prev.filter((existing) => existing.id !== created.id),
      ]);
      setHighlightedOrderId(created.id);
      setDraftItems([]);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Network error while creating order.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyUrl = async (token: string) => {
    const url = buildOrderTrackUrl(token, browserOrigin);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(token);
      setTimeout(() => {
        setCopiedToken((curr) => (curr === token ? null : curr));
      }, 2000);
    } catch {
      // Clipboard API may be unavailable on non-HTTPS origins
    }
  };

  const issuedTrackUrl =
    activeIssuedOrder?.token
      ? buildOrderTrackUrl(activeIssuedOrder.token, browserOrigin)
      : null;

  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader
        activeRoute="/cashier"
        rightSlot={
          <>
            <RealtimeBadge status={connectionStatus} />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refresh()}
              disabled={isRefreshing}
              aria-label="Refresh orders"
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
        {syncError && (
          <StatePanel
            kind="error"
            title="Unable to sync orders with Supabase"
            description={syncError}
            actionLabel="Retry Sync"
            onAction={() => void refresh()}
          />
        )}

        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.95fr] lg:items-start">
          {/* Left: Menu Selection */}
          <Card>
            <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Counter Menu</CardTitle>
                <CardDescription>
                  Tap drinks to build a customer order and broadcast its QR code.
                </CardDescription>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={loadSamplePreset}
                className="w-fit shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-caramel" aria-hidden="true" />
                Load Demo Order
              </Button>
            </CardHeader>

            <CardContent className="flex flex-col gap-5">
              <div
                role="tablist"
                aria-label="Menu categories"
                className="flex flex-wrap gap-1.5"
              >
                {MENU_CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                        isActive
                          ? "border-[#221B17] bg-[#221B17] text-[#FAF7F2]"
                          : "border-border-warm bg-[#FCFBF8] text-charcoal hover:bg-subtle hover:text-espresso",
                      )}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {filteredMenu.map((item) => {
                  const qty = draftQuantities.get(item.name) ?? 0;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex flex-col justify-between rounded-2xl border p-4 transition-all",
                        qty > 0
                          ? "border-[#C98556] bg-[#FDF8F2]"
                          : "border-[#EFE7DC] bg-[#FCFBF8] hover:border-[#D7C9B8]",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => addItem(item.name)}
                        className="cursor-pointer text-left focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold tracking-wider text-caramel uppercase">
                            {item.category}
                          </span>
                          <span className="font-mono text-[11px] text-muted">
                            ~{item.prepMinutes}m
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-semibold text-espresso">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-charcoal">
                          {item.subtitle}
                        </p>
                      </button>

                      <div className="mt-4 flex items-center justify-between border-t border-[#EFE7DC] pt-3">
                        {qty > 0 ? (
                          <div className="flex w-full items-center justify-between">
                            <span className="text-xs font-semibold text-caramel">
                              In ticket
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adjustQuantity(item.name, -1)}
                                aria-label={`Decrease ${item.name}`}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso hover:bg-subtle"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-6 text-center font-mono text-xs font-bold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustQuantity(item.name, 1)}
                                aria-label={`Increase ${item.name}`}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso hover:bg-subtle"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addItem(item.name)}
                            className="inline-flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-espresso hover:text-caramel"
                          >
                            <span>Add to order</span>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Right: Current Ticket + Issued Display QR */}
          <div className="flex flex-col gap-6">
            <Card elevated>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Current Ticket</CardTitle>
                  <CardDescription>
                    {totalItemsCount === 0
                      ? "Select items from the menu"
                      : `${totalItemsCount} item${totalItemsCount === 1 ? "" : "s"} ready to send`}
                  </CardDescription>
                </div>
                {draftItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftItems([])}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-subtle hover:text-espresso"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                {draftItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border-warm bg-[#FCFBF8] px-4 py-8 text-center">
                    <p className="text-sm font-medium text-espresso">
                      No drinks selected yet
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Tap menu cards or click Load Demo Order for Iced Latte +
                      Spanish Latte.
                    </p>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {draftItems.map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center justify-between rounded-xl border border-[#F1EAE0] bg-[#FCFBF8] px-3.5 py-2.5"
                      >
                        <span className="text-sm font-medium text-espresso">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => adjustQuantity(item.name, -1)}
                            aria-label={`Decrease ${item.name}`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso hover:bg-subtle"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-5 text-center font-mono text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQuantity(item.name, 1)}
                            aria-label={`Increase ${item.name}`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso hover:bg-subtle"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#F0C8C1] bg-[#FDF1EE] px-3.5 py-2.5 text-xs font-medium text-[#A23B2A]"
                  >
                    {submitError}
                  </div>
                )}

                <Button
                  variant="primary"
                  size="lg"
                  loading={isSubmitting}
                  disabled={draftItems.length === 0}
                  onClick={() => void handleCreateOrder()}
                  className="w-full"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  Create Order &amp; Broadcast QR
                </Button>
              </CardContent>
            </Card>

            {/* Latest Issued QR Preview */}
            {activeIssuedOrder && (
              <Card>
                <CardHeader className="bg-[#FCF9F4]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-caramel uppercase">
                        Active Customer Display QR
                      </p>
                      <CardTitle className="mt-0.5 font-mono text-xl font-bold tabular-nums">
                        Order {formatOrderNumber(activeIssuedOrder.orderNumber)}
                      </CardTitle>
                    </div>
                    <StatusBadge status={activeIssuedOrder.status} />
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-4">
                  {issuedTrackUrl && activeIssuedOrder.token ? (
                    <>
                      <QrCodeCanvas
                        value={issuedTrackUrl}
                        size={156}
                        label={`QR code for order ${activeIssuedOrder.orderNumber}`}
                      />
                      <div className="flex w-full flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              void handleCopyUrl(activeIssuedOrder.token!)
                            }
                            className="flex-1"
                          >
                            {copiedToken === activeIssuedOrder.token ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-[#1A6A43]"
                                  aria-hidden="true"
                                />
                                Copied Link
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Copy Customer Link
                              </>
                            )}
                          </Button>
                          <Link
                            href={`/order/${encodeURIComponent(activeIssuedOrder.token)}`}
                            target="_blank"
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-warm bg-surface px-3.5 text-xs font-semibold text-espresso transition-colors hover:bg-subtle"
                          >
                            Open
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                        <Link
                          href="/display"
                          target="_blank"
                          className="text-center text-xs font-medium text-muted underline-offset-4 hover:text-espresso hover:underline"
                        >
                          Open full Customer Display (/display)
                        </Link>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-muted">
                      No active token available for this order.
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Recent Orders Feed */}
        <Card>
          <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>
                Live order ledger synchronized across Cashier, Display, and Barista.
              </CardDescription>
            </div>
            <span className="font-mono text-xs text-muted">
              {orders.length} order{orders.length === 1 ? "" : "s"}
            </span>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-warm bg-[#FCFBF8] py-10 text-center">
                <p className="text-sm font-medium text-espresso">
                  No orders yet today
                </p>
                <p className="mt-1 text-xs text-muted">
                  Create your first order above to generate Order #1042 and its
                  unique QR token.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#EFE7DC] bg-[#FCFBF8] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-bold text-espresso tabular-nums">
                            {formatOrderNumber(order.orderNumber)}
                          </span>
                          <span className="text-xs text-muted">
                            {formatElapsedTime(order.createdAt)}
                          </span>
                        </div>
                      </div>
                      <StatusBadge status={order.status} size="sm" />
                    </div>

                    <OrderItemsList items={order.items} compact />

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setHighlightedOrderId(order.id)}
                        className="cursor-pointer text-xs font-semibold text-caramel hover:underline"
                      >
                        Preview QR
                      </button>
                      {order.token && (
                        <Link
                          href={`/order/${encodeURIComponent(order.token)}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-espresso hover:text-caramel"
                        >
                          Customer Link
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
