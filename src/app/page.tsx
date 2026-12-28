import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  Coffee,
  Monitor,
  QrCode,
  Receipt,
  Smartphone,
} from "lucide-react";
import { StationHeader } from "@/components/layout/StationHeader";
import { BrandMark } from "@/components/ui/BrandMark";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { OrderItemsList } from "@/components/ui/OrderItemsList";
import { OrderProgressTracker } from "@/components/ui/OrderProgressTracker";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SAMPLE_DEMO_ORDER, STATION_LINKS } from "@/lib/constants";
import { formatOrderNumber } from "@/lib/utils";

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
          <span className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-surface px-3 py-1.5 text-xs font-medium text-charcoal">
            <span className="h-2 w-2 rounded-full bg-caramel" />
            Phase 1 Foundation Ready
          </span>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-10 sm:px-6 lg:py-12">
        <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="flex flex-col gap-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border-warm bg-surface px-3.5 py-1.5 text-xs font-semibold text-charcoal">
              <Monitor className="h-3.5 w-3.5 text-caramel" aria-hidden="true" />
              <span>Multi-Device Counter Demonstration</span>
            </div>

            <h1 className="max-w-xl text-3xl font-bold tracking-tight text-espresso sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              No plastic buzzers. Just scan, roam, and sip when ready.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-charcoal">
              Cafe Pager turns every counter order into a unique, single-purpose QR
              status tracker across your cashier terminal, customer display screen,
              barista queue, and guest phone.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/cashier"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#221B17] px-5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#362B25]"
              >
                Open Cashier Console
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/display"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border-warm bg-surface px-5 text-sm font-semibold text-espresso transition-colors hover:bg-subtle"
              >
                Launch Customer Display
              </Link>
            </div>
          </div>

          <Card elevated className="overflow-hidden">
            <CardHeader className="bg-[#FCF9F4]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                    Sample Customer Experience
                  </p>
                  <CardTitle className="mt-1 font-mono text-2xl font-bold tabular-nums">
                    Order {formatOrderNumber(SAMPLE_DEMO_ORDER.orderNumber)}
                  </CardTitle>
                </div>
                <StatusBadge status="preparing" />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <OrderProgressTracker status="preparing" />

              <div className="rounded-xl border border-[#F1EAE0] bg-[#FAF7F2] px-4 py-3">
                <p className="text-sm font-semibold text-espresso">
                  Your order is being prepared.
                </p>
                <p className="mt-0.5 text-xs text-charcoal">
                  Live updates appear automatically — no app install required.
                </p>
              </div>

              <OrderItemsList items={SAMPLE_DEMO_ORDER.items} compact />

              <div className="flex items-center justify-between rounded-xl border border-dashed border-border-warm px-4 py-3 text-xs text-charcoal">
                <span className="inline-flex items-center gap-2 font-medium text-espresso">
                  <Bell className="h-4 w-4 text-caramel" aria-hidden="true" />
                  Notify me when ready
                </span>
                <span className="font-mono text-[11px] text-muted">OneSignal (Phase 5)</span>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-espresso">
                Counter Stations
              </h2>
              <p className="text-sm text-charcoal">
                Open each interface on its dedicated demo device during client walkthroughs.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {STATION_LINKS.map((station) => {
              const Icon = STATION_ICONS[station.href];
              return (
                <Link key={station.href} href={station.href} className="group block">
                  <Card className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[#D7C9B8]">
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
          </div>
        </section>

        <section>
          <Card>
            <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-subtle text-espresso">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-espresso">
                    Customer Mobile Tracker Preview
                  </h3>
                  <p className="mt-0.5 text-sm text-charcoal">
                    Inspect the mobile-first QR landing layout at{" "}
                    <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-espresso">
                      /order/[token]
                    </code>
                    .
                  </p>
                </div>
              </div>
              <Link
                href="/order/demo-preview"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border-warm bg-surface px-4 text-xs font-semibold text-espresso transition-colors hover:bg-subtle"
              >
                Preview Customer View
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border-warm bg-canvas py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
          <BrandMark compact />
          <p>
            Cafe Pager POC · Built with Next.js App Router, TypeScript, Tailwind CSS &amp;
            Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}
