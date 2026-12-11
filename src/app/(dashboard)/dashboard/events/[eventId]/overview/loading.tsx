import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LoadingRegion,
  MetricGridSkeleton,
  PageHeaderSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the event overview page. */
export default function EventOverviewLoading() {
  return (
    <LoadingRegion label="Loading event overview">
      <PageHeaderSkeleton withBack withAction />
      <div className="flex gap-4 overflow-hidden border-b border-border pb-3">
        {[1, 2, 3, 4, 5, 6, 7].map((tab) => (
          <Skeleton key={tab} className="h-5 w-24 shrink-0" />
        ))}
      </div>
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
