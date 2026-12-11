import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  FormCardSkeleton,
  LoadingRegion,
  SetupFooterSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the event media step. */
export default function EventMediaLoading() {
  return (
    <LoadingRegion label="Loading event media">
      <StepLoadingHeader
        title="Event media"
        description="Update event images, gallery and registration availability."
      />
      <FormCardSkeleton fields={3} columns={2} />
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <Skeleton key={item} className="aspect-video w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
      <SetupFooterSkeleton withAction />
    </LoadingRegion>
  );
}
