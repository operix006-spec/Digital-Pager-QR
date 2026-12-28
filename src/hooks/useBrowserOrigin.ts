"use client";

import { useSyncExternalStore } from "react";

function subscribeNoop() {
  return () => {};
}

function getBrowserOriginSnapshot(): string {
  return window.location.origin;
}

function getServerOriginSnapshot(): string {
  return "";
}

/**
 * Hydration-safe browser origin reader using React's external store contract.
 */
export function useBrowserOrigin(): string {
  return useSyncExternalStore(
    subscribeNoop,
    getBrowserOriginSnapshot,
    getServerOriginSnapshot,
  );
}
