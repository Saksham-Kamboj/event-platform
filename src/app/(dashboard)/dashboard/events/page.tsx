import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteEventMenuItem } from "@/components/forms/delete-event-button";
import { Plus } from "lucide-react";
import {
  CommonTable,
  type CommonTableColumn,
} from "@/components/shared/common-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { routes } from "@/lib/routes";
import { getOrganizationEvents } from "@/server/queries/events";

/** Renders the organization events page component. */
export default async function OrganizationEventsPage() {
  const events = await getOrganizationEvents();
  if (!events) redirect(routes.auth.login);

  type OrganizationEvent = (typeof events)[number];
  const columns: CommonTableColumn<OrganizationEvent>[] = [
    {
      id: "event",
      header: "Event",
      /** Renders the cell content for its table row. */
      cell: (event) => (
        <div>
          <Link
            href={routes.dashboard.events.section(event.id, "overview")}
            className="font-medium underline-offset-2 hover:underline"
          >
            {event.name}
          </Link>
          <p className="text-xs text-muted-foreground">{event.category}</p>
        </div>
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Events</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View and manage all events in your organization.
          </p>
        </div>
        <Button asChild>
          <Link href={routes.dashboard.events.create}>
            <Plus aria-hidden="true" className="size-4" />
            Create event
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All events</CardTitle>
          <CardDescription>
            {events.length.toLocaleString("en-IN")} events in your workspace
          </CardDescription>
        </CardHeader>
        <CardContent>
          {events.length > 0 ? (
            <CommonTable
              rows={events}
              columns={columns}
              getRowKey={(event) => event.id}
              rowActions={(event) => (
                <>
                  <DropdownMenuItem asChild>
                    <Link
                      href={routes.dashboard.events.section(
                        event.id,
                        "overview",
                      )}
                    >
                      Manage event
                    </Link>
                  </DropdownMenuItem>
                  {event.registrationCount === 0 &&
                    (event.status === "DRAFT" ||
                      event.status === "CANCELLED") && (
                      <DeleteEventMenuItem
                        eventId={event.id}
                        eventName={event.name}
                      />
                    )}
                </>
              )}
              emptyMessage="No events have been created yet."
            />
          ) : (
            <div className="rounded-md bg-muted/60 px-4 py-6 text-center">
              <p className="font-medium">No events yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create an event to start building your workspace.
              </p>
              <Button asChild className="mt-4">
                <Link href={routes.dashboard.events.create}>
                  <Plus aria-hidden="true" className="size-4" />
                  Create event
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
