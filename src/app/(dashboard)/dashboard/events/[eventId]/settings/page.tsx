import Link from "next/link";
import { notFound } from "next/navigation";
import { EventForm } from "@/components/forms/event-form";
import { PublishButton } from "@/components/forms/publish-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { EventFormValues } from "@/components/forms/event-form-types";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { getOwnedEvent } from "@/server/queries/events";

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
      <Link
        href={`/dashboard/events/${eventId}/overview`}
        className="text-sm text-primary hover:underline"
      >
        ← {event.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Event settings</h1>
      <Card className="mt-7">
        <CardHeader>
          <CardTitle>Publishing</CardTitle>
          <CardDescription>Current status: {event.status}</CardDescription>
        </CardHeader>
        <CardContent>
          {event.status === "DRAFT" && <PublishButton eventId={eventId} />}
          <p className="mt-4 text-sm text-muted-foreground">
            Public URL:{" "}
            <span className="font-mono text-primary">/event/{event.slug}</span>
          </p>
        </CardContent>
      </Card>
      <div className="mt-7">
        <h2 className="mb-4 text-xl font-semibold">Edit event details</h2>
        <EventForm eventId={eventId} initialValues={initialValues} />
      </div>
    </EventSetupFlow>
  );
}
