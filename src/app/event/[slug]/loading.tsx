import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Renders the loading state for the public event landing page. */
export default function PublicEventLoading() {
  return (
    <output
      aria-label="Loading event page"
      className="block min-h-screen bg-background"
    >
      <div className="border-b border-border bg-card px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Skeleton className="h-8 w-32" />
        </div>
      </div>
      <div className="border-b border-border bg-background px-4 py-8">
        <div className="mx-auto max-w-6xl space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-7 w-24" />
          </div>
          <Skeleton className="h-12 w-2/3 max-w-2xl" />
          <Skeleton className="h-5 w-1/2 max-w-xl" />
          <Skeleton className="h-10 w-36" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <Card>
          <CardHeader className="border-b">
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </CardContent>
        </Card>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="aspect-video w-full" />
          <div className="space-y-3">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading event page…</span>
    </output>
  );
}
