import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  FormCardSkeleton,
  LoadingRegion,
  SetupFooterSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the landing page builder step. */
export default function EventBuilderLoading() {
  return (
    <LoadingRegion label="Loading landing page builder">
      <StepLoadingHeader
        title="Landing page builder"
        description="Customize the public event page and preview it as you edit."
        actions={<Skeleton className="h-9 w-28" />}
      />
      <FormCardSkeleton fields={4} columns={2} />
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-3">
          <FormCardSkeleton fields={3} columns={2} hasTextarea />
          <FormCardSkeleton fields={2} columns={2} hasTextarea />
        </CardContent>
      </Card>
      <SetupFooterSkeleton withAction />
    </LoadingRegion>
  );
}
