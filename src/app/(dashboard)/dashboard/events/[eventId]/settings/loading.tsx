import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  LoadingRegion,
  SetupFooterSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the event settings and publish page. */
export default function EventSettingsLoading() {
  return (
    <LoadingRegion label="Loading event settings">
      <StepLoadingHeader
        title="Event settings"
        description="Control event availability and share the public registration link."
        actions={<Skeleton className="h-6 w-20" />}
      />
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-28" />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </CardContent>
      </Card>
      <SetupFooterSkeleton />
    </LoadingRegion>
  );
}
