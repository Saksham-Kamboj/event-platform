import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BackIconLink } from "@/components/dashboard/back-icon-link";
import { ShareEventLinkCard } from "@/components/dashboard/share-event-link-card";
import { DeleteEventButton } from "@/components/forms/delete-event-button";
import { EventPublishingControls } from "@/components/forms/event-publishing-controls";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getServerEnv } from "@/lib/env";
import { routes } from "@/lib/routes";
import { getOwnedEvent } from "@/server/queries/events";

/** Returns the status variant value or record to its caller. */
function getStatusVariant(status: string) {
  if (status === "PUBLISHED") return "success" as const;
  if (status === "CANCELLED") return "destructive" as const;
  return "secondary" as const;
}

const publicationStatusMessages: Record<
  string,
  { summary: string; details: string }
> = {
  CLOSED: {
    summary: "The public page is live, but registrations are closed.",
    details: "Reopen registrations anytime, or unpublish to return to draft.",
  },
  PUBLISHED: {
    summary: "The public page is live and accepting registrations.",
    details:
      "Closing registrations keeps the event page visible without accepting new signups.",
  },
  DRAFT: {
    summary: "Publish this event to make its public page available.",
    details: "Review your tickets, form, and landing page before publishing.",
  },
  CANCELLED: {
    summary: "This event is cancelled and is not publicly available.",
    details: "Cancelled events remain visible only in your workspace.",
  },
};

/** Renders the settings page component. */
export default async function SettingsPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const [event, requestHeaders] = await Promise.all([
    getOwnedEvent(eventId),
    headers(),
  ]);
  if (!event) notFound();

  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host?.startsWith("localhost") || host?.startsWith("127.0.0.1")
      ? "http"
      : "https");
  const origin = host ? `${protocol}://${host}` : getServerEnv().AUTH_URL;
  const publicPath = routes.public.event(event.slug);
  const fullPublicUrl = origin
    ? new URL(publicPath, origin).toString()
    : publicPath;
  const isPublic = event.status === "PUBLISHED" || event.status === "CLOSED";
  const statusMessages = publicationStatusMessages[event.status];

  return (
    <EventSetupFlow eventId={eventId} currentStep="publish">
      <div className="mt-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BackIconLink
              href={routes.dashboard.events.section(eventId, "overview")}
              label={`Back to ${event.name}`}
            />
            <div>
              <h1 className="text-3xl font-bold">Event settings</h1>
              <p className="text-sm text-muted-foreground">
                Control event availability and share the public registration
                link.
              </p>
            </div>
          </div>
          <Badge variant={getStatusVariant(event.status)}>{event.status}</Badge>
        </div>

        <div className="grid gap-4">
          <Card>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <h2 className="font-heading text-base font-semibold tracking-tight">
                  Publishing &amp; registrations
                </h2>
                <p className="text-sm text-muted-foreground">
                  {statusMessages.summary}
                </p>
                <p className="text-xs text-muted-foreground">
                  {statusMessages.details}
                </p>
              </div>
              <div className="shrink-0">
                <EventPublishingControls
                  eventId={eventId}
                  status={event.status}
                />
              </div>
            </CardContent>
          </Card>

          <ShareEventLinkCard
            eventName={event.name}
            publicPath={publicPath}
            fullUrl={fullPublicUrl}
            isPublic={isPublic}
            isDraft={event.status === "DRAFT"}
          />
        </div>

        {(event.status === "DRAFT" || event.status === "CANCELLED") &&
          (event.registrationCount ?? 0) === 0 && (
            <Card className="border-destructive/30">
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <h2 className="font-heading text-base font-semibold tracking-tight">
                    Delete event
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Permanently delete this draft or cancelled event and its
                    setup data. Events with registrations cannot be deleted.
                  </p>
                </div>
                <div className="shrink-0">
                  <DeleteEventButton
                    eventId={eventId}
                    eventName={event.name}
                    redirectToList
                  />
                </div>
              </CardContent>
            </Card>
          )}
      </div>
    </EventSetupFlow>
  );
}
