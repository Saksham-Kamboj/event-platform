import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Renders a step progress bar placeholder matching EventSetupFlow. */
export function SetupStepsSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-center gap-2 overflow-hidden">
      {[1, 2, 3, 4, 5, 6, 7].map((step, index) => (
        <div key={step} className="flex items-center gap-2">
          <Skeleton className="size-6 rounded-md" />
          <Skeleton className="h-4 w-16" />
          {index < 6 && <span className="h-px w-4 bg-border sm:w-8" />}
        </div>
      ))}
    </div>
  );
}

/** Renders a page header placeholder matching EventStepHeader or dashboard headers. */
export function PageHeaderSkeleton({
  withBack = false,
  withAction = false,
  actionCount = 1,
}: Readonly<{
  withBack?: boolean;
  withAction?: boolean;
  actionCount?: number;
}>) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <div className="flex items-center gap-2">
          {withBack && <Skeleton className="size-8 shrink-0 rounded-md" />}
          <Skeleton className="h-8 w-56 max-w-full" />
        </div>
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {withAction && (
        <div className="flex shrink-0 items-center gap-2">
          {Array.from({ length: actionCount }, (_, index) => (
            <Skeleton key={index} className="h-9 w-28" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Renders a bottom single-row footer placeholder matching EventSetupFooter. */
export function SetupFooterSkeleton({
  withAction = false,
}: Readonly<{ withAction?: boolean }>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
      <Skeleton className="h-9 w-32" />
      <div className="flex items-center gap-2">
        {withAction && <Skeleton className="h-9 w-32" />}
        <Skeleton className="h-9 w-36" />
      </div>
    </div>
  );
}

const gridClassByColumns = {
  1: "grid gap-3",
  2: "grid gap-3 sm:grid-cols-2",
  3: "grid gap-3 md:grid-cols-3",
} as const;

/** Renders a generic form-shaped card placeholder. */
export function FormCardSkeleton({
  fields = 4,
  columns = 2,
  hasTextarea = false,
}: Readonly<{
  fields?: number;
  columns?: 1 | 2 | 3;
  hasTextarea?: boolean;
}>) {
  const gridClass = gridClassByColumns[columns];

  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={gridClass}>
          {Array.from({ length: fields }, (_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
        {hasTextarea && (
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Renders a metric-card row placeholder for overview and admin pages. */
export function MetricGridSkeleton({
  count = 4,
}: Readonly<{ count?: number }>) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="size-4 rounded-sm" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-28" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Renders a data-table card placeholder for list pages. */
export function TableCardSkeleton({
  rows = 6,
  hasFilters = true,
}: Readonly<{ rows?: number; hasFilters?: boolean }>) {
  return (
    <Card>
      <CardHeader className="space-y-3">
        <Skeleton className="h-5 w-44" />
        {hasFilters && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-28" />
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        <Skeleton className="h-9 w-full" />
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

/** Wraps a page-specific loading layout with accessible live status announcement. */
export function LoadingRegion({
  label,
  children,
}: Readonly<{
  label: string;
  children: ReactNode;
}>) {
  return (
    <output aria-label={label} className="block space-y-4">
      {children}
      <span className="sr-only">{label}…</span>
    </output>
  );
}

/** Renders the default section loading fallback when a custom skeleton is not provided. */
export function SectionLoading() {
  return (
    <LoadingRegion label="Loading section">
      <PageHeaderSkeleton />
      <FormCardSkeleton fields={2} columns={2} hasTextarea />
    </LoadingRegion>
  );
}
