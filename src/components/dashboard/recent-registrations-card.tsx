import Link from "next/link";
import { Clock3, Plus, Users } from "lucide-react";
import type { DashboardRegistrationSummary } from "@/server/queries/dashboard";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export function RecentRegistrationsCard({
  registrations,
}: {
  registrations: DashboardRegistrationSummary[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent registrations</CardTitle>
        <CardDescription>Latest attendee activity</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {registrations.length === 0 ? (
          <Card
            variant="muted"
            className="min-h-44 items-center justify-center gap-0 px-4 py-8 text-center text-muted-foreground"
          >
            <span className="mb-3 rounded-md bg-accent p-3 text-accent-foreground">
              <Users aria-hidden="true" className="size-5" />
            </span>
            Registrations will appear here after you publish an event.
            <Button asChild size="sm" className="mt-4">
              <Link href={routes.dashboard.events.create}>
                <Plus aria-hidden="true" className="size-4" />
                Create event
              </Link>
            </Button>
          </Card>
        ) : (
          <div className="mt-3 divide-y divide-border/70">
            {registrations.map((registration) => (
              <div
                key={registration.id}
                className="flex items-start gap-3 py-4"
              >
                <div className="rounded-md bg-accent p-2.5 text-accent-foreground">
                  <Users aria-hidden="true" className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{registration.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {registration.email}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock3 aria-hidden="true" className="size-3" />
                    {formatDate(registration.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
