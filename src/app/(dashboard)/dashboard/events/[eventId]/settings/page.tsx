import Link from "next/link";
import { notFound } from "next/navigation";
import { EventForm } from "@/components/forms/event-form";
import { EventPublishingControls } from "@/components/forms/event-publishing-controls";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { EventFormValues } from "@/components/forms/event-form-types";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { DeleteEventButton } from "@/components/forms/delete-event-button";
import { getOwnedEvent } from "@/server/queries/events";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

function toIstDateTimeInput(value?: Date | null) {
  if (!value) return "";
  return new Date(value.getTime() + 330 * 60_000).toISOString().slice(0, 16);
}

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();

  const initialValues: EventFormValues = {
    name: event.name,
    description: event.description,
    category: event.category,
    date: event.date.toISOString().slice(0, 10),
    startTime: event.startTime,
    endTime: event.endTime,
    mode: event.mode === "ONLINE" ? "ONLINE" : "OFFLINE",
    venue: event.venue ?? "",
    meetingLink: event.meetingLink ?? "",
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    maxRegistrations: event.maxRegistrations?.toString() ?? "",
    registrationStart: toIstDateTimeInput(event.registrationStart),
    registrationEnd: toIstDateTimeInput(event.registrationEnd),
    bannerUrl: event.bannerUrl ?? "",
    logoUrl: event.logoUrl ?? "",
    galleryImages: event.galleryImages ?? [],
    promotionalVideoUrl: event.promotionalVideoUrl ?? "",
  };

  return (
    <EventSetupFlow eventId={eventId} currentStep="publish">
      <div className="mt-4 flex items-center gap-2">
        <BackIconLink
          href={routes.dashboard.events.section(eventId, "overview")}
          label={`Back to ${event.name}`}
        />
        <h1 className="text-3xl font-bold">Event settings</h1>
      </div>
      <Card className="mt-7">
        <CardHeader>
          <CardTitle>Publishing</CardTitle>
          <CardDescription>
            {event.status === "CLOSED"
              ? "The public page is live, but registrations are closed."
              : event.status === "PUBLISHED"
                ? "The public page is live and accepting registrations."
                : event.status === "DRAFT"
                  ? "Publish this event to make its public page available."
                  : event.status === "CANCELLED"
                    ? "This event is cancelled and is not publicly available."
                    : `Current status: ${event.status}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EventPublishingControls eventId={eventId} status={event.status} />
          <p className="mt-4 text-sm text-muted-foreground">
            Public URL:{" "}
            {event.status === "PUBLISHED" || event.status === "CLOSED" ? (
              <Link
                href={routes.public.event(event.slug)}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-primary underline-offset-4 hover:underline"
              >
                {routes.public.event(event.slug)}
              </Link>
            ) : (
              <span className="font-mono text-muted-foreground">
                {routes.public.event(event.slug)}{" "}
                {event.status === "DRAFT"
                  ? "(unavailable until published)"
                  : "(unavailable)"}
              </span>
            )}
          </p>
        </CardContent>
      </Card>
      <div className="mt-7">
        <h2 className="mb-4 text-xl font-semibold">Edit event details</h2>
        <EventForm eventId={eventId} initialValues={initialValues} />
      </div>
      {(event.status === "DRAFT" || event.status === "CANCELLED") &&
        (event.registrationCount ?? 0) === 0 && (
          <Card className="mt-7 border-destructive/30">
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
    </EventSetupFlow>
  );
}
