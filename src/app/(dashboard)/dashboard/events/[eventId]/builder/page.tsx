import { notFound } from "next/navigation";
import Link from "next/link";
import { getOwnedEvent } from "@/server/queries/events";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
export default async function BuilderPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();
  return (
    <EventSetupFlow eventId={eventId} currentStep="landing">
      <Link
        href={`/dashboard/events/${eventId}/overview`}
        className="text-sm text-indigo-600"
      >
        ← {event.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Landing page builder</h1>
      <p className="mt-2 text-slate-500">
        Choose the sections visitors will see on your event page.
      </p>
      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="surface p-6">
          <h2 className="font-bold">Page sections</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your page starts with these recommended sections.
          </p>
          <div className="mt-5 space-y-3">
            {[
              "About the event",
              "Event schedule",
              "Speakers / guests",
              "Sponsors",
              "Venue details",
              "FAQs",
              "Contact information",
            ].map((name, i) => (
              <div
                key={name}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm font-medium">{name}</span>
                </div>
                <span className="text-xs text-slate-400">Visible</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-amber-700">
            Section editing, reorder and persistence are the next implementation
            milestone.
          </p>
        </div>
        <div className="surface overflow-hidden">
          <div className="bg-linear-to-br from-indigo-700 to-violet-700 p-8 text-white">
            <span className="text-xs font-semibold tracking-widest text-indigo-100">
              EVENT PREVIEW
            </span>
            <h2 className="mt-8 text-3xl font-bold">{event.name}</h2>
            <p className="mt-3 text-sm text-indigo-100">{event.description}</p>
          </div>
          <div className="space-y-5 p-6">
            {["About the event", "Event schedule", "Venue details"].map((x) => (
              <div key={x}>
                <h3 className="font-bold">{x}</h3>
                <div className="mt-2 h-2 w-full rounded bg-slate-100" />
                <div className="mt-2 h-2 w-4/5 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </EventSetupFlow>
  );
}
