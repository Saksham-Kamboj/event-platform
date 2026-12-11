import { StepLoadingHeader } from "@/components/dashboard/event-workspace-step-bar";
import {
  FormCardSkeleton,
  LoadingRegion,
  SetupFooterSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the event details step. */
export default function EventDetailsLoading() {
  return (
    <LoadingRegion label="Loading event details">
      <StepLoadingHeader
        title="Event details"
        description="Update the event schedule, location and organizer contact."
      />
      <FormCardSkeleton fields={5} columns={2} hasTextarea />
      <FormCardSkeleton fields={2} columns={2} />
      <SetupFooterSkeleton withAction />
    </LoadingRegion>
  );
}
