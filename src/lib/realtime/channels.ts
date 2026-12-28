import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { OrderStatus } from "@/types/order";

export const STATION_COUNTER_CHANNEL = "station:counter-1";
export const STATION_EVENT_ORDERS_CHANGED = "orders_changed";
export const ORDER_EVENT_STATUS_CHANGED = "status_changed";

export function getOrderTrackChannel(token: string): string {
  return `order:${token}`;
}

export interface StationRealtimePayload {
  event: "order_created" | "order_updated";
  orderNumber: number;
  status: OrderStatus;
  timestamp: string;
}

export interface OrderTrackRealtimePayload {
  orderNumber: number;
  status: OrderStatus;
  updatedAt: string;
}

async function sendBroadcast(
  supabase: SupabaseClient<Database>,
  topic: string,
  event: string,
  payload: StationRealtimePayload | OrderTrackRealtimePayload,
): Promise<void> {
  const channel = supabase.channel(topic);
  try {
    const result = await channel.httpSend(event, payload);
    if (!result.success) {
      console.warn(`[Realtime] httpSend returned unsuccessful for ${topic}:`, result);
    }
  } catch (err) {
    console.warn(`[Realtime] Failed to broadcast on ${topic}:`, err);
  } finally {
    await supabase.removeChannel(channel);
  }
}

/**
 * Broadcasts a lightweight station sync signal to Cashier, Display, and Barista.
 * Never embeds sensitive QR tokens or internal IDs; listeners re-fetch authoritative state.
 */
export async function broadcastStationChange(
  supabase: SupabaseClient<Database>,
  payload: StationRealtimePayload,
): Promise<void> {
  await sendBroadcast(
    supabase,
    STATION_COUNTER_CHANNEL,
    STATION_EVENT_ORDERS_CHANGED,
    payload,
  );
}

/**
 * Broadcasts status progress exclusively to the customer channel scoped by the order's
 * cryptographically random token.
 */
export async function broadcastOrderTrackChange(
  supabase: SupabaseClient<Database>,
  token: string,
  payload: OrderTrackRealtimePayload,
): Promise<void> {
  await sendBroadcast(
    supabase,
    getOrderTrackChannel(token),
    ORDER_EVENT_STATUS_CHANGED,
    payload,
  );
}
