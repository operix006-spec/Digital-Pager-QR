import { StationHeader } from "@/components/layout/StationHeader";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { SkeletonBox } from "@/components/ui/Skeleton";

export default function CashierLoading() {
  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader activeRoute="/cashier" />
      <main className="mx-auto grid w-full max-w-6xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[1.25fr_1fr]">
        <Card>
          <CardHeader>
            <SkeletonBox className="h-5 w-32" />
            <SkeletonBox className="mt-1 h-4 w-56" />
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonBox key={idx} className="h-28 w-full" />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <SkeletonBox className="h-5 w-28" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <SkeletonBox className="h-24 w-full" />
            <SkeletonBox className="h-12 w-full" />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
