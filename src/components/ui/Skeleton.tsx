import { cn } from "@/lib/utils";

export function SkeletonBox({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-subtle/80", className)}
      aria-hidden="true"
    />
  );
}
