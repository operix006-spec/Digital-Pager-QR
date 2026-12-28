export interface OneSignalReadiness {
  configured: boolean;
  appIdPresent: boolean;
  message: string;
}

/**
 * Checks whether OneSignal Web Push environment configuration is active.
 * Real subscription & server delivery will be wired in Phase 5.
 */
export function getOneSignalClientReadiness(): OneSignalReadiness {
  const appIdPresent = Boolean(process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID?.trim());

  if (!appIdPresent) {
    return {
      configured: false,
      appIdPresent: false,
      message:
        "OneSignal Web Push notifications will be activated in Phase 5. Keep this page open — your status updates live automatically.",
    };
  }

  return {
    configured: true,
    appIdPresent: true,
    message: "OneSignal Web Push is configured.",
  };
}
