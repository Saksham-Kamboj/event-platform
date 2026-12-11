import {
  FormCardSkeleton,
  LoadingRegion,
  PageHeaderSkeleton,
} from "@/components/dashboard/section-loading";

/** Renders the loading state for the organization profile page. */
export default function ProfileLoading() {
  return (
    <LoadingRegion label="Loading organization profile">
      <PageHeaderSkeleton />
      <FormCardSkeleton fields={4} columns={2} hasTextarea />
    </LoadingRegion>
  );
}
