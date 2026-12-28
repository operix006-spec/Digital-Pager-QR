import { BrandMark } from "@/components/ui/BrandMark";
import { SkeletonBox } from "@/components/ui/Skeleton";

export default function DisplayLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 pt-6">
        <BrandMark />
        <SkeletonBox className="h-7 w-24 rounded-full" />
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-6">
        <div className="flex w-full flex-col items-center rounded-3xl border border-border-warm bg-surface p-10 shadow-elevated">
          <SkeletonBox className="h-14 w-40" />
          <SkeletonBox className="my-8 h-64 w-64 rounded-3xl" />
          <SkeletonBox className="h-7 w-64" />
        </div>
      </main>
    </div>
  );
}
