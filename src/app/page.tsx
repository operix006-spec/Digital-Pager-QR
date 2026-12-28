import Link from "next/link";
import { ArrowUpRight, Coffee, QrCode, Receipt } from "lucide-react";
import { ResumeOrderBanner } from "@/components/customer/ResumeOrderBanner";
import { StationHeader } from "@/components/layout/StationHeader";
import { BrandMark } from "@/components/ui/BrandMark";
import { STATION_LINKS } from "@/lib/constants";

const STATION_ICONS = {
  "/cashier": Receipt,
  "/display": QrCode,
  "/barista": Coffee,
} as const;

const FLOW_STEPS = [
  {
    num: "01",
    title: "Create at Cashier",
    detail: "Select drinks and generate a unique QR token.",
  },
  {
    num: "02",
    title: "Scan on Display",
    detail: "Customer scans the counter screen — no app needed.",
  },
  {
    num: "03",
    title: "Notify from Barista",
    detail: "Mark Ready to update the phone and send push alerts.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader
        rightSlot={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-ready-ink)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16653E] animate-pulse" />
            Live Counter Demo
          </span>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 sm:px-6 lg:py-9">
        <ResumeOrderBanner />

        {/* Signature Espresso Dark Hero Panel */}
        <section className="overflow-hidden rounded-3xl bg-[#1C1512] p-6 text-[#FAF6EF] shadow-elevated sm:p-9 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.95fr] lg:items-center">
            <div className="flex flex-col gap-4">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#E6AE82] uppercase">
                Specialty Coffee Technology
              </span>

              <h1 className="max-w-lg text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl lg:leading-[1.15]">
                Digital counter pagers built for effortless pickup.
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-[#CFC4B8] sm:text-base">
                Replace plastic buzzers with instant QR tracking across your
                cashier terminal, counter display, barista queue, and guest
                phone.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/cashier"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B85D26] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#A14E1D]"
                >
                  Open Cashier POS
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/display"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/8 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/14"
                >
                  Launch Display Screen
                </Link>
              </div>
            </div>

            <div className="grid gap-2.5 rounded-2xl border border-white/12 bg-white/5 p-4 sm:p-5">
              {FLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-3.5 rounded-xl bg-white/5 px-3.5 py-3"
                >
                  <span className="font-mono text-xs font-bold text-[#E6AE82] tabular-nums">
                    {step.num}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#C6B9AC]">
                      {step.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Station Launch Grid */}
        <section className="grid gap-4 md:grid-cols-3">
          {STATION_LINKS.map((station) => {
            const Icon = STATION_ICONS[station.href];
            return (
              <Link
                key={station.href}
                href={station.href}
                className="group block focus:outline-none"
              >
                <div className="flex h-full flex-col justify-between rounded-2xl border border-border-warm bg-surface p-5 shadow-card transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[#CBB9A3] group-focus-visible:ring-2 group-focus-visible:ring-[#1C1512]/25 sm:p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EFE6] text-caramel transition-colors group-hover:bg-[#1C1512] group-hover:text-[#FAF6EF]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-tinted px-2.5 py-1 font-mono text-[11px] font-medium text-charcoal border border-border-subtle">
                        {station.href}
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                    <h2 className="mt-4 text-lg font-semibold tracking-tight text-espresso">
                      {station.label}
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold tracking-wide text-caramel uppercase">
                      {station.role}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-charcoal">
                      {station.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-1.5 border-t border-border-subtle pt-3.5 text-xs font-semibold text-espresso group-hover:text-caramel">
                    <span>Open station</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-border-warm bg-canvas py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
          <BrandMark compact />
          <p>Cafe Pager · Digital QR Customer Notification System</p>
        </div>
      </footer>
    </div>
  );
}
