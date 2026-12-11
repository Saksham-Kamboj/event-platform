import {
  LoadingRegion,
  PageHeaderSkeleton,
  TableCardSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the organization events list page. */
export default function EventsLoading() {
  return (
    <LoadingRegion label="Loading events">
      <PageHeaderSkeleton withAction />
      <TableCardSkeleton rows={6} hasFilters />
    </LoadingRegion>
  );
}
