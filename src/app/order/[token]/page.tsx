import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { OrderItemsList } from "@/components/ui/OrderItemsList";
import { OrderProgressTracker } from "@/components/ui/OrderProgressTracker";
import { PhaseNotice } from "@/components/ui/PhaseNotice";
import { StatePanel } from "@/components/ui/StatePanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ORDER_STATUS_META, SAMPLE_DEMO_ORDER } from "@/lib/constants";
import { formatOrderNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Track Your Order",
};

interface CustomerOrderPageProps {
  params: Promise<{ token: string }>;
}

export default async function CustomerOrderPage({ params }: CustomerOrderPageProps) {
  const { token } = await params;
  const isPreviewToken = token === "demo-preview";

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-6">
        <BrandMark />
        <Link
          href="/"
          className="text-xs font-medium text-muted underline-offset-4 hover:text-espresso hover:underline"
        >
          Stations
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 py-6">
        <PhaseNotice
          stationName="Customer Tracker"
          phaseNote="Server-side token validation, expired/invalid QR states, and live Supabase status tracking activate in Phases 2 and 3. Real OneSignal Web Push connects in Phase 5."
        />

        {isPreviewToken ? (
          <Card elevated>
            <CardHeader className="bg-[#FCF9F4]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                    Design Preview
                  </p>
                  <CardTitle className="mt-1 font-mono text-3xl font-bold tabular-nums">
                    {formatOrderNumber(SAMPLE_DEMO_ORDER.orderNumber)}
                  </CardTitle>
                </div>
                <StatusBadge status="preparing" />
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-6">
              <OrderProgressTracker status="preparing" />

              <div className="rounded-2xl border border-[#F1EAE0] bg-[#FAF7F2] p-4">
                <p className="text-base font-semibold text-espresso">
                  {ORDER_STATUS_META.preparing.customerHeadline}
                </p>
                <p className="mt-1 text-sm text-charcoal">
                  {ORDER_STATUS_META.preparing.customerSubtext}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">
                  Your Items
                </h2>
                <OrderItemsList items={SAMPLE_DEMO_ORDER.items} />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Button variant="primary" size="lg" disabled className="w-full">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Enable Ready Notifications (Phase 5)
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-caramel" aria-hidden="true" />
                  <span>Read-only design preview · No database record</span>
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <StatePanel
            kind="error"
            title="Order lookup not connected yet"
            description={`Token "${token}" cannot be verified until Supabase database tables and token validation API routes are deployed in Phases 2 and 3.`}
          />
        )}
      </main>
    </div>
  );
}
