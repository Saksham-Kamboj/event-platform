import Link from "next/link";
import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import { CommonTable } from "@/components/shared/common-table";
import { ExportParticipantsButton } from "@/components/dashboard/export-participants-button";
import { QrTicketDialog } from "@/components/dashboard/qr-ticket-dialog";
import { IstDateInput } from "@/components/forms/ist-date-time-inputs";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { participantFiltersSchema } from "@/lib/validations/participants";
import { getEventParticipants } from "@/server/queries/event-management";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

type Props = {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getPageHref(
  eventId: string,
  filters: {
    q?: string;
    ticket?: string;
    from?: string;
    to?: string;
  },
  page: number,
) {
  const search = new URLSearchParams();
  if (filters.q) search.set("q", filters.q);
  if (filters.ticket) search.set("ticket", filters.ticket);
  if (filters.from)
    search.set("from", formatDate(`${filters.from}T00:00:00+05:30`));
  if (filters.to) search.set("to", formatDate(`${filters.to}T00:00:00+05:30`));
  if (page > 1) search.set("page", String(page));

  const query = search.toString();
  return routes.dashboard.events.participants(eventId, query);
}

export default async function ParticipantsPage({
  params,
  searchParams,
}: Props) {
  const [{ eventId }, rawSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const parsedFilters = participantFiltersSchema.safeParse(rawSearchParams);
  const filters = parsedFilters.success
    ? parsedFilters.data
    : participantFiltersSchema.parse({});
  const data = await getEventParticipants(eventId, filters);
  if (!data) notFound();

  const firstItem = data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const lastItem = Math.min(data.page * data.pageSize, data.total);
  const hasFilters = Boolean(
    data.filters.q ||
    data.filters.ticket ||
    data.filters.from ||
    data.filters.to,
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-2">
          <BackIconLink
            href={routes.dashboard.events.section(eventId, "overview")}
            label={`Back to ${data.event.name}`}
          />
          <div>
            <h1 className="text-3xl font-bold">Participants</h1>
            <p className="mt-1 text-muted-foreground">
              Showing {firstItem}–{lastItem} of {data.total} registrations
            </p>
          </div>
        </div>
        <ExportParticipantsButton eventId={eventId} />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Find participants</CardTitle>
        </CardHeader>
        <CardContent>
          {!parsedFilters.success && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>
                One or more filters are invalid. Review them or clear all
                filters.
              </AlertDescription>
            </Alert>
          )}
          <form
            action={routes.dashboard.events.section(eventId, "participants")}
            method="get"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
          >
            <div className="space-y-2 xl:col-span-2">
              <Label htmlFor="participant-search">Name, email or phone</Label>
              <Input
                id="participant-search"
                name="q"
                defaultValue={filters.q}
                maxLength={100}
                placeholder="Search participants"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="participant-ticket">Ticket category</Label>
              <DropdownMenuPicker
                name="ticket"
                defaultValue={filters.ticket ?? "all"}
              >
                <DropdownMenuPickerTrigger
                  id="participant-ticket"
                  className="w-full"
                >
                  <DropdownMenuPickerValue placeholder="All categories" />
                </DropdownMenuPickerTrigger>
                <DropdownMenuPickerContent>
                  <DropdownMenuPickerItem value="all">
                    All categories
                  </DropdownMenuPickerItem>
                  {data.categories.map((category) => (
                    <DropdownMenuPickerItem
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </DropdownMenuPickerItem>
                  ))}
                </DropdownMenuPickerContent>
              </DropdownMenuPicker>
            </div>
            <div className="space-y-2">
              <Label htmlFor="participant-from">Registered from</Label>
              <IstDateInput
                key={`from-${filters.from ?? ""}`}
                id="participant-from"
                name="from"
                defaultValue={
                  filters.from
                    ? formatDate(`${filters.from}T00:00:00+05:30`)
                    : ""
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="participant-to">Registered to</Label>
              <IstDateInput
                key={`to-${filters.to ?? ""}`}
                id="participant-to"
                name="to"
                defaultValue={
                  filters.to ? formatDate(`${filters.to}T00:00:00+05:30`) : ""
                }
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-5">
              <Button type="submit">Apply filters</Button>
              <Button asChild variant="outline">
                <Link href={routes.dashboard.events.participants(eventId)}>
                  Clear filters
                </Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="mt-4">
        {data.participants.length > 0 ? (
          <CommonTable
            rows={data.participants}
            getRowKey={(participant) => participant.id}
            columns={[
              {
                id: "participant",
                header: "Participant",
                cell: (participant) => participant.name,
                cellClassName: "font-semibold",
              },
              {
                id: "email",
                header: "Email",
                cell: (participant) => participant.email,
              },
              {
                id: "phone",
                header: "Phone",
                cell: (participant) => participant.phone,
              },
              {
                id: "ticket",
                header: "Ticket",
                cell: (participant) => participant.ticketCategory,
              },
              {
                id: "registration",
                header: "Registration ID",
                cell: (participant) => participant.registrationCode,
                cellClassName: "font-mono text-xs",
              },
              {
                id: "qr",
                header: "QR ticket",
                cell: (participant) => (
                  <QrTicketDialog
                    registrationCode={participant.registrationCode}
                    qrCode={participant.qrCode}
                    attendeeName={participant.name}
                    attendeeEmail={participant.email}
                    attendeePhone={participant.phone}
                    eventName={data.event.name}
                    eventSchedule={`${formatDate(data.event.date)} · ${formatTime(data.event.startTime)}`}
                    eventLocation={data.event.location}
                    ticketCategory={participant.ticketCategory}
                    registeredAt={formatDateTime(participant.createdAt)}
                    detailsHref={routes.dashboard.events.participant(
                      eventId,
                      participant.id,
                    )}
                  />
                ),
              },
              {
                id: "date",
                header: "Date",
                cell: (participant) => formatDateTime(participant.createdAt),
                cellClassName: "text-muted-foreground",
              },
              {
                id: "actions",
                header: "Actions",
                cell: (participant) => (
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={routes.dashboard.events.participant(
                        eventId,
                        participant.id,
                      )}
                    >
                      View
                    </Link>
                  </Button>
                ),
              },
            ]}
            emptyMessage="No participants match these filters."
          />
        ) : (
          <Card variant="muted">
            <CardContent className="flex flex-col items-center px-4 py-6 text-center">
              <span className="rounded-md bg-accent p-3 text-accent-foreground">
                <Users aria-hidden="true" className="size-6" />
              </span>
              <h2 className="mt-4 font-semibold">
                {hasFilters
                  ? "No participants match these filters"
                  : "No registrations yet"}
              </h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {hasFilters
                  ? "Try a different search or clear the filters to see all registrations."
                  : "Participant details will appear here after someone registers for this event."}
              </p>
              <Button asChild variant="outline" className="mt-4">
                <Link
                  href={
                    hasFilters
                      ? routes.dashboard.events.participants(eventId)
                      : routes.dashboard.events.section(eventId, "overview")
                  }
                >
                  {hasFilters ? "Clear filters" : "Back to event overview"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {data.pageCount > 1 && (
        <nav
          aria-label="Participant pages"
          className="mt-4 flex items-center justify-between gap-3"
        >
          <p className="text-sm text-muted-foreground">
            Page {data.page} of {data.pageCount}
          </p>
          <div className="flex gap-2">
            {data.page > 1 && (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={getPageHref(eventId, filters, data.page - 1)}
                  rel="prev"
                >
                  Previous
                </Link>
              </Button>
            )}
            {data.page < data.pageCount && (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={getPageHref(eventId, filters, data.page + 1)}
                  rel="next"
                >
                  Next
                </Link>
              </Button>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
