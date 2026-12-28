import Link from "next/link";
import { ArrowUpRight, Coffee, QrCode, Receipt, Smartphone } from "lucide-react";
import { ResumeOrderBanner } from "@/components/customer/ResumeOrderBanner";
import { StationHeader } from "@/components/layout/StationHeader";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { STATION_LINKS } from "@/lib/constants";

const STATION_ICONS = {
  "/cashier": Receipt,
  "/display": QrCode,
  "/barista": Coffee,
} as const;

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader
        rightSlot={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-ready-ink)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#17663F] animate-pulse" />
            Counter System Ready
          </span>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:py-10">
        <ResumeOrderBanner />

        <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-[0.12em] text-caramel uppercase">
              Digital Counter Pager
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-espresso sm:text-3xl">
              Seamless QR order tracking from counter to pickup.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-charcoal sm:text-base">
              Open each station on its dedicated screen to demonstrate live
              multi-device synchronization.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/cashier"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#211915] px-5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#352923]"
            >
              Open Cashier
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/display"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border-warm bg-surface px-5 text-sm font-semibold text-espresso transition-colors hover:bg-subtle"
            >
              Open Display
            </Link>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {STATION_LINKS.map((station) => {
            const Icon = STATION_ICONS[station.href];
            return (
              <Link
                key={station.href}
                href={station.href}
                className="group block focus:outline-none"
              >
                <Card className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[#D6C7B5] group-focus-visible:ring-2 group-focus-visible:ring-[#211915]/25">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-subtle text-caramel">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 font-mono text-[11px] font-medium text-charcoal">
                        {station.href}
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                    <CardTitle className="mt-3">{station.label}</CardTitle>
                    <CardDescription className="text-xs font-medium text-caramel">
                      {station.role}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-charcoal">
                      {station.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>

        <section className="rounded-2xl border border-border-warm bg-surface p-5 shadow-card sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-subtle text-espresso">
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-espresso">
                  Live 4-Device Demo Flow
                </h2>
                <p className="mt-0.5 text-sm text-charcoal">
                  1. Create an order in Cashier → 2. Scan the QR on Customer
                  Display → 3. Mark as Ready in Barista to trigger instant phone
                  updates and OneSignal push alerts.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-warm bg-canvas py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
          <BrandMark compact />
          <p>Cafe Pager · Real-time QR Counter Notification System</p>
        </div>
      </footer>
    </div>
  );
}
