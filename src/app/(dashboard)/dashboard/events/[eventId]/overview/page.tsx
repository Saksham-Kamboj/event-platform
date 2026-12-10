import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  Users,
  Ticket,
  ExternalLink,
  Armchair,
} from "lucide-react";
import { RegistrationTrendChart } from "@/components/dashboard/registration-trend-chart";
import { CommonTable } from "@/components/shared/common-table";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate, formatTime } from "@/lib/utils";
import { getEventManagementOverview } from "@/server/queries/event-management";
import { routes, type EventSection } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";
import { eventWorkspaceSequence } from "@/lib/event-workflow";

type OverviewTicket = NonNullable<
  Awaited<ReturnType<typeof getEventManagementOverview>>
>["tickets"][number];

/** Renders a ticket name and indicates when the category is archived. */
function renderOverviewTicketCategory(ticket: OverviewTicket) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>{ticket.name}</span>
      {!ticket.isActive && <Badge variant="secondary">Archived</Badge>}
    </span>
  );
}

/** Renders the event overview component. */
export default async function EventOverview({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const data = await getEventManagementOverview(eventId);
  if (!data) notFound();
  const tabs = eventWorkspaceSequence;
  const nextStepDescriptions: Partial<Record<EventSection, string>> = {
    details: "Update the event name, schedule, venue and organizer contact.",
    media: "Update the banner, logo, gallery and registration window.",
    tickets: "Define ticket types and capacity.",
    form: "Choose the information you need from attendees.",
    builder: "Add sections, choose colors and preview your event.",
    review: "Check all event details together before publishing.",
    participants: "Review registrations and export attendee data.",
  };
  const nextSteps = eventWorkspaceSequence.flatMap((item) => {
    const desc = nextStepDescriptions[item.section];
    return desc ? [{ name: item.title, desc, href: item.section }] : [];
  });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <Badge
            variant={
              data.event.status === "PUBLISHED" ? "success" : "secondary"
            }
          >
            {data.event.status}
          </Badge>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
            <BackIconLink
              href={routes.dashboard.events.list}
              label="Back to all events"
            />
            <h1 className="min-w-0 wrap-break-word text-3xl font-bold">
              {data.event.name}
            </h1>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {formatDate(data.event.date)} · {formatTime(data.event.startTime)}
          </p>
        </div>
        {data.event.status === "PUBLISHED" || data.event.status === "CLOSED" ? (
          <Button asChild variant="outline">
            <Link
              href={routes.public.event(data.event.slug)}
              target="_blank"
              rel="noreferrer"
            >
              Preview public page <ExternalLink aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" disabled>
            Public page unavailable
          </Button>
        )}
      </div>
      <nav
        aria-label="Event sections"
        className="mt-4 flex gap-4 overflow-x-auto border-b border-border text-sm"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.section}
            href={routes.dashboard.events.section(eventId, tab.section)}
            aria-current={tab.section === "overview" ? "page" : undefined}
            className={`border-b-2 px-1 pb-3 ${tab.section === "overview" ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {tab.title}
          </Link>
        ))}
      </nav>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Registrations",
            value: data.event.registrationCount,
            icon: Users,
          },
          {
            label: "Ticket categories",
            value: data.tickets.filter((ticket) => ticket.isActive).length,
            icon: Ticket,
          },
          {
            label: "Capacity",
            value: data.event.maxRegistrations ?? "Unlimited",
            icon: CalendarDays,
          },
          {
            label: "Seats remaining",
            value: data.event.remaining ?? "Unlimited",
            icon: Armchair,
          },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-sm font-medium text-muted-foreground">
                {label}
                <Icon aria-hidden="true" className="size-4 text-primary" />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{value}</CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <RegistrationTrendChart data={data.chartData} />
        <Card>
          <CardHeader>
            <CardTitle>Registrations by ticket</CardTitle>
          </CardHeader>
          <CardContent>
            {data.tickets.length > 0 ? (
              <CommonTable
                rows={data.tickets}
                getRowKey={(ticket) => ticket.id}
                columns={[
                  {
                    id: "ticket",
                    header: "Ticket category",
                    /** Renders the cell content for its table row. */
                    cell: renderOverviewTicketCategory,
                    cellClassName: "font-medium",
                  },
                  {
                    id: "registrations",
                    header: "Registrations",
                    /** Renders the cell content for its table row. */
                    cell: (ticket) => ticket.registrations,
                  },
                  {
                    id: "capacity",
                    header: "Capacity",
                    /** Renders the cell content for its table row. */
                    cell: (ticket) => ticket.quantity,
                  },
                  {
                    id: "remaining",
                    header: "Remaining",
                    /** Renders the cell content for its table row. */
                    cell: (ticket) => ticket.remaining,
                  },
                ]}
                emptyMessage="No ticket categories yet."
              />
            ) : (
              <div className="rounded-md bg-muted/60 px-4 py-6 text-center">
                <p className="text-sm text-muted-foreground">
                  No ticket categories have been added to this event.
                </p>
                <Button asChild size="sm" variant="outline" className="mt-4">
                  <Link
                    href={routes.dashboard.events.section(eventId, "tickets")}
                  >
                    Set up tickets
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Next steps</CardTitle>
          <CardDescription>
            Continue setting up your event or review its attendees.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {nextSteps.map((item) => (
            <Link
              key={item.href}
              href={routes.dashboard.events.section(eventId, item.href)}
              className="rounded-md border border-border p-4 transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              <p className="font-semibold">{item.name} →</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.desc}</p>
            </Link>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
