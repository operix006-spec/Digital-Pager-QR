import { StationHeader } from "@/components/layout/StationHeader";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { SkeletonBox } from "@/components/ui/Skeleton";

export default function BaristaLoading() {
  return (
    <div className="min-h-screen flex flex-col">
      <StationHeader activeRoute="/barista" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6">
        <SkeletonBox className="h-16 w-full rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx}>
              <CardHeader>
                <SkeletonBox className="h-7 w-24" />
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <SkeletonBox className="h-20 w-full" />
                <SkeletonBox className="h-11 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
