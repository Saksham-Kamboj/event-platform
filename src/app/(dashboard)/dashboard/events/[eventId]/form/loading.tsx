import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  FormCardSkeleton,
  LoadingRegion,
  SetupFooterSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the registration form builder step. */
export default function EventFormLoading() {
  return (
    <LoadingRegion label="Loading registration form">
      <StepLoadingHeader
        title="Registration form"
        description="Define the information you want to collect from attendees."
        actions={<Skeleton className="h-9 w-36" />}
      />
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </CardHeader>
      </Card>
      <FormCardSkeleton fields={2} columns={2} />
      <FormCardSkeleton fields={2} columns={2} />
      <SetupFooterSkeleton withAction />
    </LoadingRegion>
  );
}
