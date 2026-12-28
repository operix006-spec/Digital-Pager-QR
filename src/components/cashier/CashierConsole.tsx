"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  Croissant,
  CupSoda,
  ExternalLink,
  Flame,
  Minus,
  Monitor,
  Plus,
  QrCode,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StationHeader } from "@/components/layout/StationHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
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
import type { MenuCatalogItem, OrderItem, StationOrderView } from "@/types/order";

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

function CategoryIcon({ category }: { category: MenuCatalogItem["category"] }) {
  switch (category) {
    case "Cold Coffee":
      return <CupSoda className="h-4 w-4" aria-hidden="true" />;
    case "Signature":
      return <Sparkles className="h-4 w-4" aria-hidden="true" />;
    case "Espresso":
      return <Flame className="h-4 w-4" aria-hidden="true" />;
    case "Pastry":
      return <Croissant className="h-4 w-4" aria-hidden="true" />;
  }
}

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
  const [createdBannerOrderNumber, setCreatedBannerOrderNumber] = useState<
    number | null
  >(null);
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
    setCreatedBannerOrderNumber(null);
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
    setCreatedBannerOrderNumber(null);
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
      setCreatedBannerOrderNumber(created.orderNumber);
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

  const issuedTrackUrl = activeIssuedOrder?.token
    ? buildOrderTrackUrl(activeIssuedOrder.token, browserOrigin)
    : null;

  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader
        activeRoute="/cashier"
        rightSlot={
          <>
            <RealtimeBadge status={connectionStatus} liveLabel="Live Sync" />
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:py-6">
        {syncError && (
          <StatePanel
            kind="error"
            title="Unable to sync orders"
            description={syncError}
            actionLabel="Retry Sync"
            onAction={() => void refresh()}
          />
        )}

        {/* Primary POS Workspace */}
        <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
          {/* Left: Fast Tactile POS Menu */}
          <Card className="min-w-0">
            <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Coffee className="h-4 w-4 text-caramel" aria-hidden="true" />
                  <span>Counter Menu</span>
                </CardTitle>
                <p className="mt-0.5 text-xs text-charcoal">
                  Tap items to build an order ticket.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={loadSamplePreset}
                className="w-fit shrink-0"
              >
                <Sparkles
                  className="h-3.5 w-3.5 text-caramel"
                  aria-hidden="true"
                />
                Demo Order (#1042)
              </Button>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              <div
                role="tablist"
                aria-label="Menu categories"
                className="flex items-center gap-1.5 overflow-x-auto pb-1"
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
                        "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                        isActive
                          ? "border-[#1C1512] bg-[#1C1512] text-[#FAF6EF]"
                          : "border-border-warm bg-surface-tinted text-charcoal hover:bg-subtle hover:text-espresso",
                      )}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {filteredMenu.map((item) => {
                  const qty = draftQuantities.get(item.name) ?? 0;
                  const isSelected = qty > 0;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "group relative flex flex-col justify-between rounded-2xl border p-3.5 transition-all duration-150",
                        isSelected
                          ? "border-[#B85D26] bg-[#FDF7F2] shadow-xs"
                          : "border-border-subtle bg-surface-tinted hover:border-[#CFC0AE] hover:bg-white",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => addItem(item.name)}
                        className="cursor-pointer text-left focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className={cn(
                                "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
                                isSelected
                                  ? "bg-[#B85D26] text-white"
                                  : "bg-[#EFE6DA] text-charcoal group-hover:bg-[#1C1512] group-hover:text-white",
                              )}
                            >
                              <CategoryIcon category={item.category} />
                            </span>
                            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                              {item.category}
                            </span>
                          </span>

                          {isSelected ? (
                            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#1C1512] px-2 font-mono text-xs font-bold text-white tabular-nums">
                              {qty}
                            </span>
                          ) : (
                            <span className="font-mono text-[11px] text-muted">
                              ~{item.prepMinutes}m
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2.5 text-sm font-semibold text-espresso">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-charcoal">
                          {item.subtitle}
                        </p>
                      </button>

                      {isSelected ? (
                        <div className="mt-3 flex items-center justify-between border-t border-[#EADACD] pt-2.5">
                          <span className="text-xs font-semibold text-caramel">
                            Added
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => adjustQuantity(item.name, -1)}
                              aria-label={`Decrease ${item.name}`}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso transition-colors hover:bg-subtle"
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
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso transition-colors hover:bg-subtle"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addItem(item.name)}
                          className="mt-3 flex w-full cursor-pointer items-center justify-between border-t border-border-subtle pt-2.5 text-xs font-semibold text-charcoal transition-colors group-hover:text-espresso"
                        >
                          <span>Tap to add</span>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Right: Signature Dark-Capped Order Ticket + Display QR */}
          <div className="flex min-w-0 flex-col gap-5">
            <Card elevated className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 bg-[#1C1512] px-5 py-4 text-[#FAF6EF] sm:px-6">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E6AE82] uppercase">
                    New Counter Ticket
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-white">
                    {totalItemsCount === 0
                      ? "Awaiting selection"
                      : `${totalItemsCount} item${totalItemsCount === 1 ? "" : "s"} in ticket`}
                  </p>
                </div>
                {draftItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftItems([])}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-[#EFE6DA] transition-colors hover:bg-white/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>

              <CardContent className="flex flex-col gap-4">
                {draftItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border-warm bg-surface-tinted px-4 py-7 text-center">
                    <p className="text-sm font-medium text-espresso">
                      No drinks selected yet
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Tap items on the left or click Demo Order (#1042).
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface-tinted">
                    {draftItems.map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <span className="text-sm font-semibold text-espresso">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustQuantity(item.name, -1)}
                            aria-label={`Decrease ${item.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso hover:bg-subtle"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-6 text-center font-mono text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQuantity(item.name, 1)}
                            aria-label={`Increase ${item.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-warm bg-surface text-espresso hover:bg-subtle"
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

                {createdBannerOrderNumber !== null && (
                  <div className="animate-soft-enter flex items-center gap-2 rounded-xl border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--status-ready-ink)]">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Order {formatOrderNumber(createdBannerOrderNumber)} sent
                      to Customer Display.
                    </span>
                  </div>
                )}

                <Button
                  variant="caramel"
                  size="lg"
                  loading={isSubmitting}
                  disabled={draftItems.length === 0}
                  onClick={() => void handleCreateOrder()}
                  className="w-full"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  Create Order &amp; Display QR
                </Button>
              </CardContent>
            </Card>

            {/* Issued QR / Customer Display Preview */}
            {activeIssuedOrder && (
              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2 bg-surface-tinted">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-caramel uppercase">
                      Active Display QR
                    </p>
                    <CardTitle className="mt-0.5 font-mono text-xl font-bold tabular-nums">
                      Order {formatOrderNumber(activeIssuedOrder.orderNumber)}
                    </CardTitle>
                  </div>
                  <StatusBadge status={activeIssuedOrder.status} size="sm" />
                </CardHeader>
                <CardContent>
                  {issuedTrackUrl && activeIssuedOrder.token ? (
                    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                      <QrCodeCanvas
                        value={issuedTrackUrl}
                        size={126}
                        label={`QR code for order ${activeIssuedOrder.orderNumber}`}
                        className="shrink-0 rounded-2xl p-2.5 sm:p-3"
                      />
                      <div className="flex w-full flex-col gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void handleCopyUrl(activeIssuedOrder.token!)
                          }
                          className="w-full justify-center"
                        >
                          {copiedToken === activeIssuedOrder.token ? (
                            <>
                              <Check
                                className="h-3.5 w-3.5 text-[#16653E]"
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
                          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-border-warm bg-surface px-3.5 text-xs font-semibold text-espresso transition-colors hover:bg-subtle"
                        >
                          Open Customer Page
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                        <Link
                          href="/display"
                          target="_blank"
                          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-charcoal transition-colors hover:bg-subtle hover:text-espresso"
                        >
                          <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                          Open Customer Display
                        </Link>
                      </div>
                    </div>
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

        {/* Recent Orders Ledger */}
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <p className="mt-0.5 text-xs text-charcoal">
                Live status across Cashier, Display, and Barista.
              </p>
            </div>
            <span className="rounded-full bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-charcoal tabular-nums">
              {orders.length}
            </span>
          </CardHeader>

          {orders.length === 0 ? (
            <CardContent>
              <div className="rounded-xl border border-dashed border-border-warm bg-surface-tinted py-8 text-center">
                <p className="text-sm font-medium text-espresso">
                  No orders created yet
                </p>
                <p className="mt-1 text-xs text-muted">
                  New orders will appear here with live status updates.
                </p>
              </div>
            </CardContent>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {orders.map((order) => {
                const itemsSummary = order.items
                  .map((it) => `${it.quantity}× ${it.name}`)
                  .join(" · ");

                return (
                  <li
                    key={order.id}
                    className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-surface-tinted sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-espresso tabular-nums">
                          {formatOrderNumber(order.orderNumber)}
                        </span>
                        <span className="text-xs text-muted">
                          {formatElapsedTime(order.createdAt)}
                        </span>
                      </div>
                      <p className="truncate text-sm text-charcoal">
                        {itemsSummary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <StatusBadge status={order.status} size="sm" />
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setHighlightedOrderId(order.id)}
                          className="cursor-pointer text-xs font-semibold text-caramel hover:underline"
                        >
                          Show QR
                        </button>
                        {order.token && (
                          <Link
                            href={`/order/${encodeURIComponent(order.token)}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-espresso hover:text-caramel"
                          >
                            Track
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </main>
    </div>
  );
}
