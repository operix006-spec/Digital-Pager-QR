export type OrderStatus = "new" | "preparing" | "ready" | "completed";

export interface OrderItem {
  name: string;
  quantity: number;
  note?: string;
}

export interface MenuCatalogItem {
  id: string;
  name: string;
  category: "Espresso" | "Cold Coffee" | "Signature" | "Pastry";
  subtitle: string;
  prepMinutes: number;
}

/**
 * Internal database representation of an order row (`public.orders`).
 * Never serialize `id` directly to unauthenticated customer endpoints.
 */
export interface OrderRecord {
  id: string;
  order_number: number;
  items: OrderItem[];
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

/**
 * Internal database representation of `public.order_tokens`.
 */
export interface OrderTokenRecord {
  id: string;
  order_id: string;
  token: string;
  expires_at: string;
  created_at: string;
}

export type PushPlatform = "web" | "android" | "ios" | "desktop";

/**
 * Internal database representation of `public.customer_push_subscriptions`.
 */
export interface PushSubscriptionRecord {
  id: string;
  order_id: string;
  subscription_id: string;
  platform: PushPlatform;
  created_at: string;
}

/**
 * Safe customer-facing order projection returned by `/order/[token]`.
 * Intentionally omits internal database IDs and mutation capabilities.
 */
export interface PublicOrderView {
  orderNumber: number;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export type OrderTrackResult =
  | { state: "found"; order: PublicOrderView }
  | { state: "expired"; orderNumber: number }
  | { state: "invalid" };

/**
 * Station projection used by Cashier, Customer Display, and Barista routes.
 */
export interface StationOrderView {
  id: string;
  orderNumber: number;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  token: string | null;
  expiresAt: string | null;
}

export interface PushNotificationPreparation {
  readyToDispatch: boolean;
  provider: "onesignal";
  subscriberCount: number;
  subscriptionIds: string[];
  payload: {
    title: string;
    body: string;
    orderNumber: number;
  };
  note: string;
}

export interface OrderStatusMeta {
  status: OrderStatus;
  label: string;
  shortLabel: string;
  customerHeadline: string;
  customerSubtext: string;
  stepIndex: number;
}
