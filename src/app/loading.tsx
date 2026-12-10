import { Skeleton } from "@/components/ui/skeleton";

/** Renders the loading state for this route segment. */
export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="mx-auto max-w-7xl space-y-4 p-4 sm:p-4"
    >
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
      <span className="sr-only">Loading page content…</span>
    </div>
  );
}
