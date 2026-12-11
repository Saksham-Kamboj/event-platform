import { Skeleton } from "@/components/ui/skeleton";
import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  FormCardSkeleton,
  LoadingRegion,
  SetupFooterSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the final pre-publish review step. */
export default function EventReviewLoading() {
  return (
    <LoadingRegion label="Loading final review">
      <StepLoadingHeader
        title="Final review"
        description="Check all event details together before publishing."
        actions={<Skeleton className="h-6 w-20" />}
      />
      <FormCardSkeleton fields={6} columns={3} />
      <FormCardSkeleton fields={4} columns={2} />
      <FormCardSkeleton fields={3} columns={3} />
      <SetupFooterSkeleton />
    </LoadingRegion>
  );
}
