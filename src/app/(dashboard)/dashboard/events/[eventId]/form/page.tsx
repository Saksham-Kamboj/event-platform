import Link from "next/link";
import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { RegistrationFormBuilder } from "@/components/forms/registration-form-builder";
import { getOwnedRegistrationForm } from "@/server/queries/registration-forms";
import { routes } from "@/lib/routes";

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
      <Link
        href={routes.dashboard.events.section(eventId, "overview")}
        className="text-sm text-indigo-600"
      >
        ← {form.eventName}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Registration form</h1>
      <p className="mt-2 text-muted-foreground">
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
