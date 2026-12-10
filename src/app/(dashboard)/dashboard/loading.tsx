import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Renders the dashboard loading component. */
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-4 p-2">
      <Card className="gap-4 p-4">
        <CardHeader className="space-y-3 p-0">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-5 w-80 max-w-full" />
        </CardHeader>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-4 w-28" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        {[1, 2].map((index) => (
          <Card key={index} className="min-h-72">
            <CardHeader>
              <Skeleton className="h-5 w-40" />
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-12 w-full" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
      <span className="sr-only">Loading dashboard content…</span>
    </div>
  );
}
