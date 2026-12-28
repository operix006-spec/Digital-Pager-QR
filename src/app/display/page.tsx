import type { Metadata } from "next";
import { QrCode } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Card, CardContent } from "@/components/ui/Card";
import { PhaseNotice } from "@/components/ui/PhaseNotice";
import { DISPLAY_COPY } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Customer Display",
};

export default function CustomerDisplayPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-6 pt-6">
        <BrandMark />
        <span className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-surface px-3.5 py-1.5 text-xs font-medium text-charcoal">
          <span className="h-2 w-2 rounded-full bg-caramel" />
          Display Standby
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
        <PhaseNotice
          stationName="Customer Display"
          phaseNote="Real-time Supabase listener and live scannable QR generation will connect here in Phases 2 and 3 without page refresh."
        />

        <Card elevated className="w-full max-w-xl">
          <CardContent className="flex flex-col items-center px-8 py-12 text-center">
            <span className="rounded-full bg-subtle px-4 py-1.5 font-mono text-xs font-semibold tracking-wider text-charcoal uppercase">
              Station 1 · Counter Screen
            </span>

            <div className="my-8 flex h-64 w-64 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D7C9B8] bg-[#FCFBF8] p-6">
              <QrCode className="h-20 w-20 text-espresso/75" aria-hidden="true" />
              <span className="mt-3 font-mono text-xs text-muted">
                Live QR Slot
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
              {DISPLAY_COPY.scanPrompt}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-charcoal">
              {DISPLAY_COPY.waitingSubtext}
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
