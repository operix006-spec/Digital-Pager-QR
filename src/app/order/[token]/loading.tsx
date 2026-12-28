import { BrandMark } from "@/components/ui/BrandMark";
import { Card, CardContent } from "@/components/ui/Card";
import { SkeletonBox } from "@/components/ui/Skeleton";

export default function OrderTrackerLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-4 pt-5 sm:px-5">
        <BrandMark />
        <SkeletonBox className="h-6 w-16 rounded-full" />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-5 sm:px-5">
        <Card className="rounded-3xl">
          <CardContent className="flex flex-col gap-5 p-6">
            <SkeletonBox className="h-12 w-32" />
            <SkeletonBox className="h-16 w-full rounded-2xl" />
            <SkeletonBox className="h-8 w-full" />
            <SkeletonBox className="h-24 w-full" />
            <SkeletonBox className="h-12 w-full" />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
