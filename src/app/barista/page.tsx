import type { Metadata } from "next";
import { StationHeader } from "@/components/layout/StationHeader";
import { PhaseNotice } from "@/components/ui/PhaseNotice";
import { StatePanel } from "@/components/ui/StatePanel";

export const metadata: Metadata = {
  title: "Barista Queue",
};

export default function BaristaPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader
        activeRoute="/barista"
        rightSlot={
          <span className="rounded-full border border-border-warm bg-surface px-3 py-1 font-mono text-xs text-charcoal">
            Barista Line
          </span>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <PhaseNotice
          stationName="Barista Dashboard"
          phaseNote="Active queue cards, New → Preparing → Ready status controls, and completed history will connect to Supabase Realtime in Phases 2 and 3."
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <StatePanel
            kind="empty"
            title="Active Orders Queue"
            description="Orders placed by the cashier will stream here in real time with a prominent Mark as Ready control."
          />
          <StatePanel
            kind="empty"
            title="Completed Orders"
            description="Orders marked Ready or Picked Up will appear separately here for counter handoff tracking."
          />
        </div>
      </main>
    </div>
  );
}
