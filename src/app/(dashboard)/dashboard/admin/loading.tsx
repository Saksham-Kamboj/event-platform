import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LoadingRegion,
  MetricGridSkeleton,
  PageHeaderSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the admin overview page. */
export default function AdminLoading() {
  return (
    <LoadingRegion label="Loading platform overview">
      <PageHeaderSkeleton />
      <MetricGridSkeleton count={4} />
      <div className="grid gap-4 lg:grid-cols-2">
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
