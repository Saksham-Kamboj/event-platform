import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Full dashboard chrome placeholder shown while the authenticated shell
 * (session + sidebar data) streams in — avoids a blank or content-only flash
 * when navigating from the public site into /dashboard.
 */
export function DashboardChromeSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading dashboard"
      className="flex h-svh w-full overflow-hidden"
    >
      <aside className="hidden h-full w-72 shrink-0 border-r border-border bg-sidebar p-4 md:flex md:flex-col md:gap-4">
        <Skeleton className="h-8 w-32" />
        <div className="space-y-2">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-8 w-full" />
          ))}
        </div>
        <Skeleton className="mt-2 h-4 w-24" />
        <div className="space-y-2">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-8 w-full" />
          ))}
        </div>
        <div className="mt-auto space-y-3 border-t border-border pt-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
          <Skeleton className="size-8 md:hidden" />
          <Skeleton className="h-5 w-48 max-w-[50%]" />
          <Skeleton className="ml-auto h-8 w-28" />
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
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
        </div>
      </div>
      <span className="sr-only">Loading dashboard workspace…</span>
    </div>
  );
}
