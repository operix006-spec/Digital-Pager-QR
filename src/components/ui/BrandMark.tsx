import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  href?: string;
  compact?: boolean;
  className?: string;
}

export function BrandMark({ href = "/", compact = false, className }: BrandMarkProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#221B17] text-[#FAF7F2] shadow-sm">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M5 10.5H15.5V14.5C15.5 17.2614 13.2614 19.5 10.5 19.5H10C7.23858 19.5 5 17.2614 5 14.5V10.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 11.5H17C18.3807 11.5 19.5 12.6193 19.5 14C19.5 15.3807 18.3807 16.5 17 16.5H15.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M8.5 6.5C8.5 5.4 9.3 4.8 10.25 4.5M12 6.5C12 5.4 12.8 4.8 13.75 4.5"
            stroke="#E3A472"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-sm font-bold tracking-[0.08em] text-espresso">
            CAFE PAGER
          </span>
          <span className="mt-1 text-[11px] font-medium text-muted">
            QR Order Tracker
          </span>
        </span>
      )}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
