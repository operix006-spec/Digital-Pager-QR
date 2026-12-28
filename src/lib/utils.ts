export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatOrderNumber(orderNumber: number): string {
  return `#${orderNumber}`;
}

export function formatTimeShort(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "--:--";
  }

  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatElapsedTime(isoTimestamp: string, nowMs: number = Date.now()): string {
  const createdMs = new Date(isoTimestamp).getTime();
  if (Number.isNaN(createdMs)) {
    return "Just now";
  }

  const diffSeconds = Math.max(0, Math.floor((nowMs - createdMs) / 1000));
  if (diffSeconds < 60) {
    return "Just now";
  }

  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export function getPublicAppUrl(fallbackOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  if (fallbackOrigin) {
    return fallbackOrigin.replace(/\/+$/, "");
  }

  return "http://localhost:3000";
}
