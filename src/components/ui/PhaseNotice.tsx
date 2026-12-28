import { Database } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";

interface PhaseNoticeProps {
  stationName: string;
  phaseNote: string;
}

export function PhaseNotice({ stationName, phaseNote }: PhaseNoticeProps) {
  return (
    <Card className="border-[#E8D7C5] bg-[#FDF8F2]">
      <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F3E4D4] text-caramel">
            <Database className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wider text-caramel uppercase">
              Phase 1 Foundation · {stationName}
            </p>
            <p className="mt-0.5 text-sm text-charcoal">{phaseNote}</p>
          </div>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-border-warm bg-surface px-3 py-1 font-mono text-xs font-medium text-charcoal">
          Awaiting Phase 2–3 Wiring
        </span>
      </CardContent>
    </Card>
  );
}
