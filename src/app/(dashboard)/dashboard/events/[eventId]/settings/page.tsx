import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { ShareEventLinkCard } from "@/components/dashboard/share-event-link-card";
import { DeleteEventButton } from "@/components/forms/delete-event-button";
import { EventPublishingControls } from "@/components/forms/event-publishing-controls";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getServerEnv } from "@/lib/env";
import { routes } from "@/lib/routes";
import { getOwnedEvent } from "@/server/queries/events";
import { getOwnedEventSetupProgress } from "@/server/queries/event-setup-progress";
import { getOwnedEventPublishReadiness } from "@/server/services/event-publish-readiness";
import { isEventReviewCurrent } from "@/server/services/event-review";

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
  const [event, requestHeaders, progress] = await Promise.all([
    getOwnedEvent(eventId),
    headers(),
    getOwnedEventSetupProgress(eventId),
  ]);
  if (!event || !progress) notFound();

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
  const readiness =
    event.status === "DRAFT" || event.status === "CLOSED"
      ? await getOwnedEventPublishReadiness(
          eventId,
          event.organizationId.toString(),
        )
      : null;
  const reviewIsCurrent = isEventReviewCurrent(readiness?.event ?? event);
  const canPublish = (readiness?.ready ?? true) && reviewIsCurrent;

  return (
    <EventSetupFlow eventId={eventId} currentStep="publish" progress={progress}>
      <div className="mt-4 space-y-4">
        <EventStepHeader
          backHref={routes.dashboard.events.section(eventId, "overview")}
          backLabel={`Back to ${event.name}`}
          title="Event settings"
          description="Control event availability and share the public registration link."
          actions={
            <Badge variant={getStatusVariant(event.status)}>
              {event.status}
            </Badge>
          }
        />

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
                  canPublish={canPublish}
                />
              </div>
            </CardContent>
          </Card>

          {readiness && !readiness.ready && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>
                Complete required fields before publishing
              </AlertTitle>
              <AlertDescription className="mt-2 space-y-2">
                <ul className="space-y-2">
                  {readiness.missing.map((item) => (
                    <li
                      key={`${item.step}-${item.message}`}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>
                        <strong className="font-medium">
                          {item.stepLabel}:
                        </strong>{" "}
                        {item.message}
                      </span>
                      <Button asChild size="sm" variant="outline">
                        <Link
                          href={routes.dashboard.events.section(
                            eventId,
                            item.step,
                          )}
                        >
                          Edit {item.stepLabel}
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {readiness?.ready && !reviewIsCurrent && (
            <Alert>
              <AlertCircle aria-hidden="true" />
              <AlertTitle>
                Review the current setup before publishing
              </AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  Publishing is available after the review is complete.
                </span>
                <Button asChild size="sm" variant="outline">
                  <Link
                    href={routes.dashboard.events.section(eventId, "review")}
                  >
                    Go to review
                  </Link>
                </Button>
              </AlertDescription>
            </Alert>
          )}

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
