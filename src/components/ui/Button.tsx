import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "caramel" | "ready" | "secondary" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#211915] text-[#FAF7F2] hover:bg-[#352923] focus-visible:ring-[#211915]/30 shadow-xs",
  caramel:
    "bg-[#B5622C] text-white hover:bg-[#9D5222] focus-visible:ring-[#B5622C]/35 shadow-xs",
  ready:
    "bg-[#17663F] text-white hover:bg-[#125332] focus-visible:ring-[#17663F]/35 shadow-xs",
  secondary:
    "border border-border-warm bg-surface text-espresso hover:bg-subtle focus-visible:ring-[#211915]/20",
  ghost:
    "bg-transparent text-charcoal hover:bg-subtle hover:text-espresso focus-visible:ring-[#211915]/20",
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: "h-9 rounded-xl px-3.5 text-xs font-semibold",
  md: "h-11 rounded-xl px-4 text-sm font-semibold",
  lg: "h-12 rounded-xl px-5 text-sm font-semibold sm:text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 focus-visible:ring-2 focus-visible:outline-none active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50",
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
