import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  FormCardSkeleton,
  LoadingRegion,
  SetupFooterSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the ticket categories step. */
export default function EventTicketsLoading() {
  return (
    <LoadingRegion label="Loading ticket categories">
      <StepLoadingHeader
        title="Ticket categories"
        description="Create free ticket types and set how many seats are available in each."
        actions={<Skeleton className="h-9 w-36" />}
      />
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </CardHeader>
      </Card>
      <FormCardSkeleton fields={2} columns={2} hasTextarea />
      <FormCardSkeleton fields={2} columns={2} hasTextarea />
      <SetupFooterSkeleton withAction />
    </LoadingRegion>
  );
}
