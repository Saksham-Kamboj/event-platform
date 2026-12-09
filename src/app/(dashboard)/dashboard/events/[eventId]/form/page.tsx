import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { RegistrationFormBuilder } from "@/components/forms/registration-form-builder";
import { getOwnedRegistrationForm } from "@/server/queries/registration-forms";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

export default async function FormPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const form = await getOwnedRegistrationForm(eventId);
  if (!form) notFound();

  return (
    <EventSetupFlow eventId={eventId} currentStep="form">
      <div className="mt-4 flex items-center gap-2">
        <BackIconLink
          href={routes.dashboard.events.section(eventId, "overview")}
          label={`Back to ${form.eventName}`}
        />
        <h1 className="text-3xl font-bold">Registration form</h1>
      </div>
      <p className="mt-1 text-muted-foreground">
        Define the information you want to collect from attendees.
      </p>
      <div className="mt-7">
        <RegistrationFormBuilder
          eventId={form.eventId}
          initialFields={form.fields}
        />
      </div>
    </EventSetupFlow>
  );
}
