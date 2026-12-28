import { randomBytes } from "node:crypto";
import { ORDER_STATUS_META } from "@/lib/constants";
import {
  broadcastOrderTrackChange,
  broadcastStationChange,
} from "@/lib/realtime/channels";
import {
  assertValidStatusTransition,
  isValidOrderTokenFormat,
  isValidUuid,
  parseOrderStatus,
  ValidationError,
  validateCreateOrderItems,
} from "@/lib/orders/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import type {
  OrderItem,
  OrderTrackResult,
  PushNotificationPreparation,
  PushPlatform,
  StationOrderView,
} from "@/types/order";

const TOKEN_TTL_HOURS = 12;

function parseStoredItems(raw: Json): OrderItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const parsed: OrderItem[] = [];
  for (const entry of raw) {
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const name = typeof entry.name === "string" ? entry.name : "";
      const quantity = typeof entry.quantity === "number" ? entry.quantity : 0;
      const note = typeof entry.note === "string" ? entry.note : undefined;
      if (name && quantity > 0) {
        parsed.push(note ? { name, quantity, note } : { name, quantity });
      }
    }
  }
  return parsed;
}

function generateSecureToken(): string {
  // 24 random bytes -> 32 URL-safe base64url chars (192 bits of entropy)
  return randomBytes(24).toString("base64url");
}

function selectLatestToken(
  tokens:
    | Array<{ token: string; expires_at: string; created_at: string }>
    | null
    | undefined,
): { token: string | null; expiresAt: string | null } {
  if (!tokens || tokens.length === 0) {
    return { token: null, expiresAt: null };
  }

  const sorted = [...tokens].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const newest = sorted[0];
  return newest
    ? { token: newest.token, expiresAt: newest.expires_at }
    : { token: null, expiresAt: null };
}

export async function createOrderWithToken(
  rawItems: unknown,
): Promise<StationOrderView> {
  const items = validateCreateOrderItems(rawItems);
  const supabase = createSupabaseServerClient();

  const serializedItems: Json[] = items.map((item) =>
    item.note
      ? { name: item.name, quantity: item.quantity, note: item.note }
      : { name: item.name, quantity: item.quantity },
  );

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .insert({
      items: serializedItems,
      status: "new",
    })
    .select("id, order_number, items, status, created_at, updated_at")
    .single();

  if (orderError || !orderRow) {
    throw new Error(`Failed to create order: ${orderError?.message ?? "unknown error"}`);
  }

  const token = generateSecureToken();
  const expiresAt = new Date(
    Date.now() + TOKEN_TTL_HOURS * 60 * 60 * 1000,
  ).toISOString();

  const { error: tokenError } = await supabase.from("order_tokens").insert({
    order_id: orderRow.id,
    token,
    expires_at: expiresAt,
  });

  if (tokenError) {
    // Compensate so no order exists without a tracking token
    await supabase.from("orders").delete().eq("id", orderRow.id);
    throw new Error(`Failed to issue order QR token: ${tokenError.message}`);
  }

  const status = parseOrderStatus(orderRow.status);

  await broadcastStationChange(supabase, {
    event: "order_created",
    orderNumber: orderRow.order_number,
    status,
    timestamp: orderRow.created_at,
  });

  return {
    id: orderRow.id,
    orderNumber: orderRow.order_number,
    items: parseStoredItems(orderRow.items),
    status,
    createdAt: orderRow.created_at,
    updatedAt: orderRow.updated_at,
    token,
    expiresAt,
  };
}

export async function listOrdersForStations(
  limit = 40,
): Promise<StationOrderView[]> {
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, items, status, created_at, updated_at, order_tokens(token, expires_at, created_at)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch orders: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const latestToken = selectLatestToken(row.order_tokens);
    return {
      id: row.id,
      orderNumber: row.order_number,
      items: parseStoredItems(row.items),
      status: parseOrderStatus(row.status),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      token: latestToken.token,
      expiresAt: latestToken.expiresAt,
    };
  });
}

export async function getActiveDisplayOrder(): Promise<StationOrderView | null> {
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, items, status, created_at, updated_at, order_tokens(token, expires_at, created_at)",
    )
    .in("status", ["new", "preparing", "ready"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch active display order: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const latestToken = selectLatestToken(data.order_tokens);

  return {
    id: data.id,
    orderNumber: data.order_number,
    items: parseStoredItems(data.items),
    status: parseOrderStatus(data.status),
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    token: latestToken.token,
    expiresAt: latestToken.expiresAt,
  };
}

export async function updateOrderStatus(
  orderId: unknown,
  rawNextStatus: unknown,
): Promise<{
  order: StationOrderView;
  pushPreparation: PushNotificationPreparation | null;
}> {
  if (!isValidUuid(orderId)) {
    throw new ValidationError("Invalid order ID.");
  }

  const nextStatus = parseOrderStatus(rawNextStatus);
  const supabase = createSupabaseServerClient();

  const { data: existing, error: fetchError } = await supabase
    .from("orders")
    .select(
      "id, order_number, items, status, created_at, updated_at, order_tokens(token, expires_at, created_at)",
    )
    .eq("id", orderId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to load order: ${fetchError.message}`);
  }

  if (!existing) {
    throw new ValidationError("Order not found.", 404);
  }

  const currentStatus = parseOrderStatus(existing.status);
  assertValidStatusTransition(currentStatus, nextStatus);

  const { data: updated, error: updateError } = await supabase
    .from("orders")
    .update({ status: nextStatus })
    .eq("id", orderId)
    .select("id, order_number, items, status, created_at, updated_at")
    .single();

  if (updateError || !updated) {
    throw new Error(`Failed to update order status: ${updateError?.message ?? "unknown"}`);
  }

  const latestToken = selectLatestToken(existing.order_tokens);
  const finalStatus = parseOrderStatus(updated.status);

  await broadcastStationChange(supabase, {
    event: "order_updated",
    orderNumber: updated.order_number,
    status: finalStatus,
    timestamp: updated.updated_at,
  });

  if (
    latestToken.token &&
    latestToken.expiresAt &&
    new Date(latestToken.expiresAt).getTime() > Date.now()
  ) {
    await broadcastOrderTrackChange(supabase, latestToken.token, {
      orderNumber: updated.order_number,
      status: finalStatus,
      updatedAt: updated.updated_at,
    });
  }

  let pushPreparation: PushNotificationPreparation | null = null;
  if (finalStatus === "ready" && currentStatus !== "ready") {
    const { data: subs } = await supabase
      .from("customer_push_subscriptions")
      .select("subscription_id")
      .eq("order_id", updated.id);

    const subscriptionIds = (subs ?? []).map((row) => row.subscription_id);
    pushPreparation = {
      readyToDispatch: false,
      provider: "onesignal",
      subscriberCount: subscriptionIds.length,
      subscriptionIds,
      payload: {
        title: `Order #${updated.order_number} Ready`,
        body: ORDER_STATUS_META.ready.customerHeadline,
        orderNumber: updated.order_number,
      },
      note: "OneSignal server-side notification delivery will be activated in Phase 5.",
    };
  }

  return {
    order: {
      id: updated.id,
      orderNumber: updated.order_number,
      items: parseStoredItems(updated.items),
      status: finalStatus,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
      token: latestToken.token,
      expiresAt: latestToken.expiresAt,
    },
    pushPreparation,
  };
}

export async function getPublicOrderByToken(
  token: string,
): Promise<OrderTrackResult> {
  if (!isValidOrderTokenFormat(token)) {
    return { state: "invalid" };
  }

  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from("order_tokens")
    .select(
      "expires_at, orders(order_number, items, status, created_at, updated_at)",
    )
    .eq("token", token)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to verify order token: ${error.message}`);
  }

  if (!data || !data.orders) {
    return { state: "invalid" };
  }

  const orderRow = Array.isArray(data.orders) ? data.orders[0] : data.orders;
  if (!orderRow) {
    return { state: "invalid" };
  }

  if (new Date(data.expires_at).getTime() <= Date.now()) {
    return { state: "expired", orderNumber: orderRow.order_number };
  }

  return {
    state: "found",
    order: {
      orderNumber: orderRow.order_number,
      items: parseStoredItems(orderRow.items),
      status: parseOrderStatus(orderRow.status),
      createdAt: orderRow.created_at,
      updatedAt: orderRow.updated_at,
      expiresAt: data.expires_at,
    },
  };
}

export async function registerPushSubscriptionForToken(
  token: string,
  subscriptionId: string,
  platform: PushPlatform,
): Promise<{ orderNumber: number; saved: true }> {
  if (!isValidOrderTokenFormat(token)) {
    throw new ValidationError("Invalid order token.", 404);
  }

  const trimmedSubId = subscriptionId.trim();
  if (!trimmedSubId || trimmedSubId.length > 256) {
    throw new ValidationError("Invalid push subscription ID.");
  }

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("order_tokens")
    .select("order_id, expires_at, orders(order_number)")
    .eq("token", token)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to verify token for push registration: ${error.message}`);
  }

  if (!data || !data.orders) {
    throw new ValidationError("Order token not found.", 404);
  }

  if (new Date(data.expires_at).getTime() <= Date.now()) {
    throw new ValidationError("Order token has expired.", 410);
  }

  const orderRow = Array.isArray(data.orders) ? data.orders[0] : data.orders;
  if (!orderRow) {
    throw new ValidationError("Order not found.", 404);
  }

  const { error: upsertError } = await supabase
    .from("customer_push_subscriptions")
    .upsert(
      {
        order_id: data.order_id,
        subscription_id: trimmedSubId,
        platform,
      },
      { onConflict: "order_id,subscription_id" },
    );

  if (upsertError) {
    throw new Error(`Failed to store push subscription: ${upsertError.message}`);
  }

  return { orderNumber: orderRow.order_number, saved: true };
}
