import { Skeleton } from "@/components/ui/skeleton";
import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  LoadingRegion,
  TableCardSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the event participants page. */
export default function ParticipantsLoading() {
  return (
    <LoadingRegion label="Loading participants">
      <StepLoadingHeader
        title="Participants"
        description="Search attendees, inspect registration answers, and export CSV."
        actions={<Skeleton className="h-9 w-32" />}
      />
      <TableCardSkeleton rows={7} hasFilters />
    </LoadingRegion>
  );
}
