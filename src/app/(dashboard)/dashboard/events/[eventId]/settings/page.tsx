import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BackIconLink } from "@/components/dashboard/back-icon-link";
import { ShareEventLinkCard } from "@/components/dashboard/share-event-link-card";
import { DeleteEventButton } from "@/components/forms/delete-event-button";
import { EventPublishingControls } from "@/components/forms/event-publishing-controls";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerEnv } from "@/lib/env";
import { routes } from "@/lib/routes";
import { getOwnedEvent } from "@/server/queries/events";

function getStatusVariant(status: string) {
  if (status === "PUBLISHED") return "success" as const;
  if (status === "CANCELLED") return "destructive" as const;
  return "secondary" as const;
}

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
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
            <CardHeader>
              <CardTitle>Publishing &amp; registrations</CardTitle>
              <CardDescription>
                {event.status === "CLOSED"
                  ? "The public page is live, but registrations are closed."
                  : event.status === "PUBLISHED"
                    ? "The public page is live and accepting registrations."
                    : event.status === "DRAFT"
                      ? "Publish this event to make its public page available."
                      : "This event is cancelled and is not publicly available."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <EventPublishingControls
                eventId={eventId}
                status={event.status}
              />
              <p className="text-xs text-muted-foreground">
                {event.status === "PUBLISHED"
                  ? "Closing registrations keeps the event page visible without accepting new signups."
                  : event.status === "CLOSED"
                    ? "Reopen registrations anytime, or unpublish to return to draft."
                    : event.status === "DRAFT"
                      ? "Review your tickets, form, and landing page before publishing."
                      : "Cancelled events remain visible only in your workspace."}
              </p>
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
              <CardHeader>
                <CardTitle>Delete event</CardTitle>
                <CardDescription>
                  Permanently delete this draft or cancelled event and its setup
                  data. Events with registrations cannot be deleted.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DeleteEventButton
                  eventId={eventId}
                  eventName={event.name}
                  redirectToList
                />
              </CardContent>
            </Card>
          )}
      </div>
    </EventSetupFlow>
  );
}
