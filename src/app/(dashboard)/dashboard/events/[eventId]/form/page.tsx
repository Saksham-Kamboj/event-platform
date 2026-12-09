import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnedEvent } from "@/server/queries/events";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
export default async function FormPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();
  return (
    <EventSetupFlow eventId={eventId} currentStep="form">
      <Link
        href={`/dashboard/events/${eventId}/overview`}
        className="text-sm text-indigo-600"
      >
        ← {event.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Registration form</h1>
      <p className="mt-2 text-slate-500">
        Define the information you want to collect from attendees.
      </p>
      <div className="surface mt-7 p-6">
        <h2 className="font-bold">Default attendee details</h2>
        <div className="mt-4 space-y-3">
          {[
            "Full name · Required",
            "Email address · Required",
            "Phone number · Required",
          ].map((x) => (
            <div
              key={x}
              className="rounded-lg border border-slate-200 p-3 text-sm"
            >
              {x}
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <p className="font-semibold">Add custom fields</p>
          <p className="mt-1 text-sm text-slate-500">
            Short text, long text, dropdown, radio, checkbox, number and date.
          </p>
          <p className="mt-3 text-xs text-amber-700">
            Custom field editor and save action are not yet wired in this
            starter.
          </p>
        </div>
      </div>
    </EventSetupFlow>
  );
}
