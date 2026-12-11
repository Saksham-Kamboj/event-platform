import {
  LoadingRegion,
  MetricGridSkeleton,
  PageHeaderSkeleton,
  SetupStepsSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/section-loading";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shown while the event workspace shell (progress + step bar) resolves.
 * Replaces the previous `fallback={null}` blank screen on first open.
 */
export function EventWorkspaceLoading() {
  return (
    <LoadingRegion label="Loading event workspace">
      <div className="mb-4">
        <SetupStepsSkeleton />
      </div>
      <PageHeaderSkeleton withAction />
      <MetricGridSkeleton count={4} />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-44" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
        <TableCardSkeleton rows={4} hasFilters={false} />
      </div>
    </LoadingRegion>
  );
}
