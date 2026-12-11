import {
  LoadingRegion,
  MetricGridSkeleton,
  PageHeaderSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/section-loading";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Renders the loading state for the event overview page (step bar comes from layout). */
export default function EventOverviewLoading() {
  return (
    <LoadingRegion label="Loading event overview">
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
