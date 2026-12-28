import type { PushPlatform } from "@/types/order";

export interface PushDeviceContext {
  platform: PushPlatform;
  isIos: boolean;
  isStandalonePwa: boolean;
  requiresIosHomeScreen: boolean;
}

export type OrderPushActivationResult =
  | {
      ok: true;
      subscriptionId: string;
      platform: PushPlatform;
    }
  | {
      ok: false;
      reason:
        | "not_configured"
        | "ios_pwa_required"
        | "unsupported"
        | "denied"
        | "sdk_unavailable"
        | "error";
      message: string;
    };

export function detectPushDeviceContext(): PushDeviceContext {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      platform: "web",
      isIos: false,
      isStandalonePwa: false,
      requiresIosHomeScreen: false,
    };
  }

  const ua = navigator.userAgent || "";
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isStandalonePwa =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

  const platform: PushPlatform = isIos
    ? "ios"
    : isAndroid
      ? "android"
      : /Windows|Macintosh|Linux/i.test(ua)
        ? "desktop"
        : "web";

  return {
    platform,
    isIos,
    isStandalonePwa,
    requiresIosHomeScreen: isIos && !isStandalonePwa,
  };
}

export function isOneSignalConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID?.trim());
}

async function waitForOneSignal(): Promise<OneSignalV16Instance | null> {
  if (typeof window === "undefined" || !isOneSignalConfigured()) {
    return null;
  }

  if (window.__cafePagerOneSignalInitPromise) {
    await window.__cafePagerOneSignalInitPromise;
  }

  return await new Promise<OneSignalV16Instance | null>((resolve) => {
    const timer = window.setTimeout(() => resolve(null), 6500);
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push((OneSignal) => {
      window.clearTimeout(timer);
      resolve(OneSignal);
    });
  });
}

async function waitForSubscriptionId(
  OneSignal: OneSignalV16Instance,
  timeoutMs = 7000,
): Promise<string | null> {
  const immediate = OneSignal.User?.PushSubscription?.id;
  if (immediate && OneSignal.User.PushSubscription.optedIn) {
    return immediate;
  }

  return await new Promise<string | null>((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      OneSignal.User.PushSubscription.removeEventListener("change", handler);
      resolve(OneSignal.User?.PushSubscription?.id ?? null);
    }, timeoutMs);

    const handler = (event: OneSignalPushSubscriptionChangeEvent) => {
      if (event.current?.id && event.current?.optedIn) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        OneSignal.User.PushSubscription.removeEventListener("change", handler);
        resolve(event.current.id);
      }
    };

    OneSignal.User.PushSubscription.addEventListener("change", handler);
  });
}

async function saveOrderPushSubscription(
  token: string,
  subscriptionId: string,
  platform: PushPlatform,
): Promise<void> {
  const response = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, subscriptionId, platform }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(body.error ?? "Could not link push subscription to order.");
  }
}

export async function syncExistingPushSubscription(
  token: string,
): Promise<OrderPushActivationResult | null> {
  const context = detectPushDeviceContext();
  if (!isOneSignalConfigured() || context.requiresIosHomeScreen) {
    return null;
  }

  const OneSignal = await waitForOneSignal();
  if (!OneSignal || window.__cafePagerOneSignalInitError) {
    return null;
  }

  const subscriptionId = OneSignal.User?.PushSubscription?.id;
  const optedIn = Boolean(OneSignal.User?.PushSubscription?.optedIn);
  if (!subscriptionId || !optedIn) {
    return null;
  }

  try {
    await saveOrderPushSubscription(token, subscriptionId, context.platform);
    return { ok: true, subscriptionId, platform: context.platform };
  } catch {
    return null;
  }
}

export async function requestOrderPushSubscription(
  token: string,
): Promise<OrderPushActivationResult> {
  if (!isOneSignalConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      message: "Push notifications are not configured on this environment.",
    };
  }

  const context = detectPushDeviceContext();
  if (context.requiresIosHomeScreen) {
    return {
      ok: false,
      reason: "ios_pwa_required",
      message:
        "Apple requires Home Screen installation for iPhone push alerts: tap Share → Add to Home Screen, open Cafe Pager, then tap Notify Me.",
    };
  }

  const OneSignal = await waitForOneSignal();
  if (!OneSignal) {
    return {
      ok: false,
      reason: "sdk_unavailable",
      message:
        "Could not load OneSignal push service (check network or ad-blocker). Live on-screen updates are still active.",
    };
  }

  if (window.__cafePagerOneSignalInitError) {
    return {
      ok: false,
      reason: "error",
      message: `Push registration unavailable on this domain (${window.__cafePagerOneSignalInitError}). Live screen updates remain active.`,
    };
  }

  if (!OneSignal.Notifications.isPushSupported()) {
    return {
      ok: false,
      reason: "unsupported",
      message:
        "Web Push is not supported in this browser. Keep this tab open for live on-screen updates.",
    };
  }

  try {
    await OneSignal.Notifications.requestPermission();
  } catch (err) {
    return {
      ok: false,
      reason: "error",
      message:
        err instanceof Error
          ? err.message
          : "Notification permission prompt failed.",
    };
  }

  if (!OneSignal.Notifications.permission) {
    return {
      ok: false,
      reason: "denied",
      message:
        "Notification permission was dismissed or blocked in browser settings. Live updates will continue on this screen.",
    };
  }

  const subscriptionId = await waitForSubscriptionId(OneSignal);
  if (!subscriptionId) {
    return {
      ok: false,
      reason: "error",
      message:
        "Permission granted, but push subscription ID did not register yet. Please tap again in a moment.",
    };
  }

  try {
    await saveOrderPushSubscription(token, subscriptionId, context.platform);
    return {
      ok: true,
      subscriptionId,
      platform: context.platform,
    };
  } catch (err) {
    return {
      ok: false,
      reason: "error",
      message:
        err instanceof Error
          ? err.message
          : "Failed to save notification subscription.",
    };
  }
}
