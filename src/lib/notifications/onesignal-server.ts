import { ORDER_STATUS_META } from "@/lib/constants";
import { buildOrderTrackUrl, getPublicAppUrl } from "@/lib/utils";
import type { PushDeliveryResult } from "@/types/order";

interface SendOrderReadyParams {
  orderNumber: number;
  token: string | null;
  subscriptionIds: string[];
}

/**
 * Sends a real OneSignal Web Push notification from the server using
 * `ONESIGNAL_REST_API_KEY`. Never call from browser code.
 */
export async function sendOrderReadyPushNotification({
  orderNumber,
  token,
  subscriptionIds,
}: SendOrderReadyParams): Promise<PushDeliveryResult> {
  if (typeof window !== "undefined") {
    throw new Error(
      "sendOrderReadyPushNotification must only run on the server.",
    );
  }

  const subscriberCount = subscriptionIds.length;
  if (subscriberCount === 0) {
    return {
      provider: "onesignal",
      attempted: false,
      delivered: false,
      subscriberCount: 0,
      recipients: 0,
      notificationId: null,
      note: "No push subscribers linked to this order (live screen updates sent).",
    };
  }

  const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID?.trim();
  const restApiKey = process.env.ONESIGNAL_REST_API_KEY?.trim();

  if (!appId || !restApiKey) {
    return {
      provider: "onesignal",
      attempted: false,
      delivered: false,
      subscriberCount,
      recipients: 0,
      notificationId: null,
      note: "OneSignal server credentials are missing.",
    };
  }

  const targetUrl = token
    ? buildOrderTrackUrl(token, getPublicAppUrl())
    : getPublicAppUrl();

  try {
    const response = await fetch("https://api.onesignal.com/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Key ${restApiKey}`,
      },
      body: JSON.stringify({
        app_id: appId,
        include_subscription_ids: subscriptionIds,
        headings: { en: `Order #${orderNumber} is Ready!` },
        contents: { en: ORDER_STATUS_META.ready.customerHeadline },
        url: targetUrl,
        ios_sound: "default",
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      id?: string;
      recipients?: number;
      errors?: unknown;
    };

    if (!response.ok || data.errors) {
      const errorDetail =
        typeof data.errors === "string"
          ? data.errors
          : Array.isArray(data.errors)
            ? data.errors.join(", ")
            : `HTTP ${response.status}`;

      return {
        provider: "onesignal",
        attempted: true,
        delivered: false,
        subscriberCount,
        recipients: data.recipients ?? 0,
        notificationId: data.id ?? null,
        note: `OneSignal delivery error: ${errorDetail}`,
      };
    }

    const recipients = typeof data.recipients === "number" ? data.recipients : 0;

    return {
      provider: "onesignal",
      attempted: true,
      delivered: recipients > 0,
      subscriberCount,
      recipients,
      notificationId: data.id ?? null,
      note:
        recipients > 0
          ? `Push notification delivered to ${recipients} subscriber(s).`
          : "OneSignal accepted request but reported 0 active recipients.",
    };
  } catch (err) {
    return {
      provider: "onesignal",
      attempted: true,
      delivered: false,
      subscriberCount,
      recipients: 0,
      notificationId: null,
      note:
        err instanceof Error
          ? `OneSignal request failed: ${err.message}`
          : "OneSignal network request failed.",
    };
  }
}
