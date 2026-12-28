import type { Metadata } from "next";
import { StationHeader } from "@/components/layout/StationHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { PhaseNotice } from "@/components/ui/PhaseNotice";
import { StatePanel } from "@/components/ui/StatePanel";
import { CAFE_MENU } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Cashier Station",
};

export default function CashierPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader
        activeRoute="/cashier"
        rightSlot={
          <span className="rounded-full border border-border-warm bg-surface px-3 py-1 font-mono text-xs text-charcoal">
            Station: Counter 1
          </span>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <PhaseNotice
          stationName="Cashier Console"
          phaseNote="The menu composer and order layout are ready. Database persistence, cryptographic QR token issuance, and customer screen broadcast will connect in Phases 2 and 3."
        />

        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.9fr]">
          <Card>
            <CardHeader>
              <CardTitle>Menu Items</CardTitle>
              <CardDescription>
                Curated demo drinks ready to compose orders (including Order #1042 items).
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {CAFE_MENU.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-[#F1EAE0] bg-[#FCFBF8] p-4"
                >
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-caramel uppercase">
                      {item.category}
                    </span>
                    <h3 className="mt-1 text-sm font-semibold text-espresso">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-xs text-charcoal">{item.subtitle}</p>
                  </div>
                  <p className="mt-3 font-mono text-[11px] text-muted">
                    Est. {item.prepMinutes} min
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-6">
            <StatePanel
              kind="empty"
              title="Order ticket composer"
              description="Interactive order creation, unique QR token generation, and live recent orders will activate once Supabase backend tables are deployed in Phase 2."
            />
          </div>
        </div>
      </main>
    </div>
  );
}
