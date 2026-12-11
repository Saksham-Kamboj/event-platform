import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import ParticipantsLoading from "@/app/(dashboard)/dashboard/events/[eventId]/participants/loading";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { CommonTable } from "@/components/shared/common-table";
import { ExportParticipantsButton } from "@/components/dashboard/export-participants-button";
import { ParticipantFilters } from "@/components/dashboard/participant-filters";
import { QrTicketDialog } from "@/components/dashboard/qr-ticket-dialog";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { participantFiltersSchema } from "@/lib/validations/participants";
import { getEventParticipants } from "@/server/queries/event-management";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

type Props = {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type ParticipantsPageData = NonNullable<
  Awaited<ReturnType<typeof getEventParticipants>>
>;
type ParticipantRow = ParticipantsPageData["participants"][number];
type ParticipantEvent = ParticipantsPageData["event"];

/** Creates a row renderer that supplies event details to each QR ticket. */
function createParticipantQrRenderer(eventId: string, event: ParticipantEvent) {
  return function renderParticipantQr(participant: ParticipantRow) {
    return (
      <QrTicketDialog
        registrationCode={participant.registrationCode}
        qrCode={participant.qrCode}
        attendeeName={participant.name}
        attendeeEmail={participant.email}
        attendeePhone={participant.phone}
        eventName={event.name}
        eventSchedule={`${formatDate(event.date)} \u00b7 ${formatTime(event.startTime)}`}
        eventLocation={event.location}
        ticketCategory={participant.ticketCategory}
        registeredAt={formatDateTime(participant.createdAt)}
        detailsHref={routes.dashboard.events.participant(
          eventId,
          participant.id,
        )}
      />
    );
  };
}

/** Creates a row-action renderer that links to the selected participant. */
function createParticipantActionRenderer(eventId: string) {
  return function renderParticipantAction(participant: ParticipantRow) {
    return (
      <DropdownMenuItem asChild>
        <Link
          href={routes.dashboard.events.participant(eventId, participant.id)}
        >
          View details
        </Link>
      </DropdownMenuItem>
    );
  };
}

/** Builds a participant-list URL while preserving the active filters. */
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

/** Loads and renders the participants table inside a Suspense boundary. */
async function ParticipantsContent({ params, searchParams }: Readonly<Props>) {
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

  const hasFilters = Boolean(
    data.filters.q ||
    data.filters.ticket ||
    data.filters.from ||
    data.filters.to,
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <BackIconLink
            href={routes.dashboard.events.section(eventId, "overview")}
            label={`Back to ${data.event.name}`}
          />
          <h1 className="text-3xl font-bold">Participants</h1>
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
                One or more filters are invalid. Review the entered values.
              </AlertDescription>
            </Alert>
          )}
          <ParticipantFilters
            eventId={eventId}
            categories={data.categories}
            initialFilters={{
              q: filters.q ?? "",
              ticket: filters.ticket ?? "all",
              from: filters.from
                ? formatDate(`${filters.from}T00:00:00+05:30`)
                : "",
              to: filters.to ? formatDate(`${filters.to}T00:00:00+05:30`) : "",
            }}
          />
        </CardContent>
      </Card>

      <div className="mt-4">
        {data.participants.length > 0 || hasFilters ? (
          <Card>
            <CardContent className="space-y-4">
              <CommonTable
                rows={data.participants}
                getRowKey={(participant) => participant.id}
                columns={[
                  {
                    id: "participant",
                    header: "Participant",
                    /** Renders the cell content for its table row. */
                    cell: (participant) => participant.name,
                    cellClassName: "font-semibold",
                  },
                  {
                    id: "email",
                    header: "Email",
                    /** Renders the cell content for its table row. */
                    cell: (participant) => participant.email,
                  },
                  {
                    id: "phone",
                    header: "Phone",
                    /** Renders the cell content for its table row. */
                    cell: (participant) => participant.phone,
                  },
                  {
                    id: "ticket",
                    header: "Ticket",
                    /** Renders the cell content for its table row. */
                    cell: (participant) => participant.ticketCategory,
                  },
                  {
                    id: "registration",
                    header: "Registration ID",
                    /** Renders the cell content for its table row. */
                    cell: (participant) => participant.registrationCode,
                    cellClassName: "font-mono text-xs",
                  },
                  {
                    id: "qr",
                    header: "QR ticket",
                    /** Renders the cell content for its table row. */
                    cell: createParticipantQrRenderer(eventId, data.event),
                  },
                  {
                    id: "date",
                    header: "Date",
                    /** Renders the cell content for its table row. */
                    cell: (participant) =>
                      formatDateTime(participant.createdAt),
                    cellClassName: "text-muted-foreground",
                  },
                ]}
                rowActions={createParticipantActionRenderer(eventId)}
                emptyMessage="No participants match these filters."
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {data.total.toLocaleString("en-IN")} registrations · Page{" "}
                  {data.page} of {data.pageCount}
                </p>
                <div className="flex gap-2">
                  {data.page > 1 ? (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={getPageHref(eventId, filters, data.page - 1)}
                        rel="prev"
                      >
                        Previous
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" disabled>
                      Previous
                    </Button>
                  )}
                  {data.page < data.pageCount ? (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={getPageHref(eventId, filters, data.page + 1)}
                        rel="next"
                      >
                        Next
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" disabled>
                      Next
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card variant="muted">
            <CardContent className="flex flex-col items-center px-4 py-6 text-center">
              <span className="rounded-md bg-accent p-3 text-accent-foreground">
                <Users aria-hidden="true" className="size-6" />
              </span>
              <h2 className="mt-4 font-semibold">No registrations yet</h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Participant details will appear here after someone registers for
                this event.
              </p>
              <Button asChild variant="outline" className="mt-4">
                <Link
                  href={routes.dashboard.events.section(eventId, "overview")}
                >
                  Back to event overview
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

/** Renders the participants page component. */
export default function ParticipantsPage({
  params,
  searchParams,
}: Readonly<Props>) {
  return (
    <Suspense fallback={<ParticipantsLoading />}>
      <ParticipantsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
