import Link from "next/link";
import { redirect } from "next/navigation";
import { EventTakedownMenuItem } from "@/components/dashboard/event-takedown-menu-item";
import { OrganizationIdentity } from "@/components/dashboard/organization-identity";
import { DeleteEventMenuItem } from "@/components/forms/delete-event-button";
import {
  CommonTable,
  type CommonTableColumn,
} from "@/components/shared/common-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAdminEvents } from "@/server/queries/admin";
import { routes } from "@/lib/routes";
import { formatDate } from "@/lib/utils";

type AdminEventsPageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

/** Renders the admin events page component. */
export default async function AdminEventsPage({
  searchParams,
}: AdminEventsPageProps) {
  const data = await getAdminEvents(await searchParams);
  if (!data) redirect(routes.dashboard.admin.events);

  type AdminEvent = (typeof data.events)[number];
  const columns: CommonTableColumn<AdminEvent>[] = [
    {
      id: "event",
      header: "Event",
      /** Renders the cell content for its table row. */
      cell: (event) => (
        <div>
          <p className="font-medium">{event.name}</p>
          <p className="text-xs text-muted-foreground">
            {event.category} ·{" "}
            {event.status === "PUBLISHED" || event.status === "CLOSED" ? (
              <Link
                className="underline underline-offset-2"
                href={routes.public.event(event.slug)}
                target="_blank"
                rel="noreferrer"
              >
                Public page
              </Link>
            ) : (
              event.slug
            )}
          </p>
        </div>
      ),
    },
    {
      id: "organization",
      header: "Organization",
      /** Renders the cell content for its table row. */
      cell: (event) =>
        event.organization ? (
          <OrganizationIdentity
            name={event.organization.name}
            email={event.organization.email}
            logoUrl={event.organization.logoUrl}
          />
        ) : (
          "Organization unavailable"
        ),
    },
    {
      id: "date",
      header: "Event date",
      /** Renders the cell content for its table row. */
      cell: (event) => formatDate(event.date),
    },
    {
      id: "registrations",
      header: "Registrations",
      /** Renders the cell content for its table row. */
      cell: (event) => event.registrationCount.toLocaleString("en-IN"),
    },
    {
      id: "status",
      header: "Status",
      /** Renders the cell content for its table row. */
      cell: (event) => (
        <Badge
          variant={
            event.status === "PUBLISHED"
              ? "success"
              : event.status === "CANCELLED"
                ? "destructive"
                : "secondary"
          }
        >
          {event.status}
        </Badge>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform events</CardTitle>
        <CardDescription>
          Review all events and take down reported or inappropriate public
          pages. Takedowns cancel the event and preserve its registration
          records.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.events.length > 0 ? (
          <CommonTable
            rows={data.events}
            columns={columns}
            getRowKey={(event) => event.id}
            rowActions={(event) =>
              event.status === "PUBLISHED" || event.status === "CLOSED" ? (
                <EventTakedownMenuItem
                  eventId={event.id}
                  eventName={event.name}
                />
              ) : event.status === "CANCELLED" &&
                event.registrationCount === 0 ? (
                <DeleteEventMenuItem
                  eventId={event.id}
                  eventName={event.name}
                  scope="admin"
                />
              ) : null
            }
            emptyMessage="No events have been created yet."
          />
        ) : (
          <div className="rounded-md bg-muted/60 px-4 py-6 text-center">
            <p className="font-medium">No events have been created yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Review organizations to see which teams can start publishing.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href={routes.dashboard.admin.organizations}>
                Review organizations
              </Link>
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {data.total.toLocaleString("en-IN")} events · Page {data.page} of{" "}
            {data.pageCount}
          </p>
          <div className="flex gap-2">
            {data.page > 1 ? (
              <Button asChild size="sm" variant="outline">
                <Link href={routes.dashboard.admin.eventsPage(data.page - 1)}>
                  Previous
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Previous
              </Button>
            )}
            {data.page < data.pageCount ? (
              <Button asChild size="sm" variant="outline">
                <Link href={routes.dashboard.admin.eventsPage(data.page + 1)}>
                  Next
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Next
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
