import { notFound } from "next/navigation";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { EventForm } from "@/components/forms/event-form";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { toEventFormValues } from "@/components/forms/event-form-types";
import { routes } from "@/lib/routes";
import { getOwnedEvent } from "@/server/queries/events";
import { getOwnedEventSetupProgress } from "@/server/queries/event-setup-progress";

type Props = {
  eventId: string;
  step: "details" | "media";
};

/** Renders the event editor step page component. */
export async function EventEditorStepPage({ eventId, step }: Readonly<Props>) {
  const [event, progress] = await Promise.all([
    getOwnedEvent(eventId),
    getOwnedEventSetupProgress(eventId),
  ]);
  if (!event || !progress) notFound();

  const isDetails = step === "details";
  const title = isDetails ? "Event details" : "Event media";
  const description = isDetails
    ? "Update the event schedule, location and organizer contact."
    : "Update event images, gallery and registration availability.";

  return (
    <EventSetupFlow
      eventId={eventId}
      currentStep={step}
      progress={progress}
      hideFooter
    >
      <div className="space-y-4">
        <EventStepHeader
          backHref={routes.dashboard.events.section(eventId, "overview")}
          backLabel={`Back to ${event.name}`}
          title={title}
          description={description}
        />
        <EventForm
          eventId={eventId}
          initialValues={toEventFormValues(event)}
          editStep={step}
        />
      </div>
    </EventSetupFlow>
  );
}
