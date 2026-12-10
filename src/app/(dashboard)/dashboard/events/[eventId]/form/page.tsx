import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { RegistrationFormBuilder } from "@/components/forms/registration-form-builder";
import { getOwnedRegistrationForm } from "@/server/queries/registration-forms";
import { getOwnedEventSetupProgress } from "@/server/queries/event-setup-progress";
import { routes } from "@/lib/routes";

/** Renders the form page component. */
export default async function FormPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const [form, progress] = await Promise.all([
    getOwnedRegistrationForm(eventId),
    getOwnedEventSetupProgress(eventId),
  ]);
  if (!form || !progress) notFound();

  return (
    <EventSetupFlow
      eventId={eventId}
      currentStep="form"
      progress={progress}
      hideFooter
    >
      <div className="mt-4">
        <RegistrationFormBuilder
          eventId={form.eventId}
          initialFields={form.fields}
          backHref={routes.dashboard.events.section(eventId, "overview")}
          backLabel={`Back to ${form.eventName}`}
        />
      </div>
    </EventSetupFlow>
  );
}
