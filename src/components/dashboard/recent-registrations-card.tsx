import Link from "next/link";
import { Clock3, Plus, Users } from "lucide-react";
import type { DashboardRegistrationSummary } from "@/server/queries/dashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";

/** Renders the recent registrations card component. */
export function RecentRegistrationsCard({
  registrations,
}: Readonly<{
  registrations: DashboardRegistrationSummary[];
}>) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Recent registrations</CardTitle>
        <CardDescription>Latest attendee activity</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {registrations.length === 0 ? (
          <Card
            size="sm"
            variant="muted"
            className="min-h-32 items-center justify-center gap-0 px-3 py-4 text-center text-muted-foreground"
          >
            <span className="mb-2 rounded-md bg-accent p-2.5 text-accent-foreground">
              <Users aria-hidden="true" className="size-5" />
            </span>
            Registrations will appear here after you publish an event.
            <Button asChild size="sm" className="mt-3">
              <Link href={routes.dashboard.events.create}>
                <Plus aria-hidden="true" className="size-4" />
                Create event
              </Link>
            </Button>
          </Card>
        ) : (
          <div className="divide-y divide-border/70">
            {registrations.map((registration) => (
              <Link
                key={registration.id}
                href={routes.dashboard.events.participant(
                  registration.eventId,
                  registration.id,
                )}
                className="flex items-start gap-2.5 rounded-md px-1 py-2.5 transition-colors hover:bg-muted/40"
              >
                <div className="rounded-md bg-accent p-2 text-accent-foreground">
                  <Users aria-hidden="true" className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <p className="truncate text-sm font-semibold">
                      {registration.name}
                    </p>
                    <Badge variant="secondary">
                      {registration.ticketCategory}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {registration.eventName} ·{" "}
                    <span className="font-mono">
                      {registration.registrationCode}
                    </span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock3 aria-hidden="true" className="size-3" />
                    {formatDateTime(registration.createdAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
