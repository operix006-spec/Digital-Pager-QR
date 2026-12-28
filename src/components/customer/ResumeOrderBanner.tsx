"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, Coffee } from "lucide-react";
import { LAST_ORDER_TOKEN_KEY } from "@/components/customer/CustomerOrderTracker";
import { Card, CardContent } from "@/components/ui/Card";

function subscribeNoop() {
  return () => {};
}

function getStoredTokenSnapshot(): string | null {
  try {
    return window.localStorage.getItem(LAST_ORDER_TOKEN_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

export function ResumeOrderBanner() {
  const savedToken = useSyncExternalStore(
    subscribeNoop,
    getStoredTokenSnapshot,
    getServerSnapshot,
  );

  if (!savedToken) {
    return null;
  }

  return (
    <Card className="border-[#C98556] bg-[#FDF8F2]">
      <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3E4D4] text-caramel">
            <Coffee className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-espresso">
              Active order pass found on this device
            </p>
            <p className="text-xs text-charcoal">
              Return to your live order tracker and enable ready alerts.
            </p>
          </div>
        </div>
        <Link
          href={`/order/${encodeURIComponent(savedToken)}`}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#221B17] px-4 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#362B25]"
        >
          Resume My Order
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
