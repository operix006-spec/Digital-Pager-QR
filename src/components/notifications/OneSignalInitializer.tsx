"use client";

import Script from "next/script";

declare global {
  interface OneSignalPushSubscriptionChangeEvent {
    previous: { id?: string | null; optedIn: boolean };
    current: { id?: string | null; optedIn: boolean };
  }

  interface OneSignalV16Instance {
    init(options: {
      appId: string;
      allowLocalhostAsSecureOrigin?: boolean;
      serviceWorkerPath?: string;
    }): Promise<void>;
    Notifications: {
      permission: boolean;
      isPushSupported(): boolean;
      requestPermission(): Promise<void>;
    };
    User: {
      PushSubscription: {
        id: string | null | undefined;
        token: string | null | undefined;
        optedIn: boolean | undefined;
        addEventListener(
          event: "change",
          callback: (ev: OneSignalPushSubscriptionChangeEvent) => void,
        ): void;
        removeEventListener(
          event: "change",
          callback: (ev: OneSignalPushSubscriptionChangeEvent) => void,
        ): void;
      };
    };
  }

  interface Window {
    OneSignalDeferred?: Array<(OneSignal: OneSignalV16Instance) => void | Promise<void>>;
    __cafePagerOneSignalInitPromise?: Promise<void>;
    __cafePagerOneSignalInitError?: string;
  }
}

export function OneSignalInitializer() {
  const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID?.trim();
  if (!appId) {
    return null;
  }

  const handleLoad = () => {
    if (typeof window === "undefined") return;
    if (window.__cafePagerOneSignalInitPromise) return;

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.__cafePagerOneSignalInitPromise = new Promise<void>((resolve) => {
      window.OneSignalDeferred!.push(async (OneSignal) => {
        try {
          await OneSignal.init({
            appId,
            allowLocalhostAsSecureOrigin: true,
          });
          window.__cafePagerOneSignalInitError = undefined;
        } catch (err) {
          window.__cafePagerOneSignalInitError =
            err instanceof Error
              ? err.message
              : "OneSignal could not initialize on this origin.";
        } finally {
          resolve();
        }
      });
    });
  };

  return (
    <Script
      src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"
      strategy="afterInteractive"
      onLoad={handleLoad}
    />
  );
}
