import { notFound } from "next/navigation";
import { BackIconLink } from "@/components/dashboard/back-icon-link";
import { EventForm } from "@/components/forms/event-form";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { toEventFormValues } from "@/components/forms/event-form-types";
import { routes } from "@/lib/routes";
import { getOwnedEvent } from "@/server/queries/events";

type Props = {
  eventId: string;
  step: "details" | "media";
};

/** Renders the event editor step page component. */
export async function EventEditorStepPage({ eventId, step }: Readonly<Props>) {
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();

  const isDetails = step === "details";
  const title = isDetails ? "Event details" : "Event media";
  const description = isDetails
    ? "Update the event schedule, location and organizer contact."
    : "Update event images, gallery and registration availability.";

  return (
    <EventSetupFlow eventId={eventId} currentStep={step}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BackIconLink
            href={routes.dashboard.events.section(eventId, "overview")}
            label={`Back to ${event.name}`}
          />
          <h1 className="text-3xl font-bold">{title}</h1>
        </div>
        <p className="text-muted-foreground">{description}</p>
        <EventForm
          eventId={eventId}
          initialValues={toEventFormValues(event)}
          editStep={step}
        />
      </div>
    </EventSetupFlow>
  );
}
