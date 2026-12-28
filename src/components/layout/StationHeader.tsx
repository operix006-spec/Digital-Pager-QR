import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { STATION_LINKS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface StationHeaderProps {
  activeRoute?: "/cashier" | "/display" | "/barista";
  rightSlot?: ReactNode;
}

export function StationHeader({ activeRoute, rightSlot }: StationHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border-warm bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandMark />
          <nav
            aria-label="Counter stations"
            className="hidden items-center gap-1 rounded-xl border border-border-warm bg-surface p-1 md:flex"
          >
            {STATION_LINKS.map((station) => {
              const isActive = activeRoute === station.href;
              return (
                <Link
                  key={station.href}
                  href={station.href}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    isActive
                      ? "bg-[#221B17] text-[#FAF7F2]"
                      : "text-charcoal hover:bg-subtle hover:text-espresso",
                  )}
                >
                  {station.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">{rightSlot}</div>
      </div>
    </header>
  );
}
