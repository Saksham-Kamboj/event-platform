import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnedEvent } from "@/server/queries/events";
import { PublishButton } from "@/components/forms/publish-button";
export default async function SettingsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();
  return (
    <>
      <Link
        href={`/dashboard/events/${eventId}/overview`}
        className="text-sm text-indigo-600"
      >
        ← {event.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Event settings</h1>
      <div className="surface mt-7 p-6">
        <h2 className="font-bold">Publishing</h2>
        <p className="mt-2 text-sm text-slate-500">
          Current status: {event.status}
        </p>
        {event.status === "DRAFT" && (
          <div className="mt-4">
            <PublishButton eventId={eventId} />
          </div>
        )}
        <p className="mt-3 text-sm text-slate-500">
          Publishing and cancellation actions will be added after the landing
          page and registration flow are complete.
        </p>
        <p className="mt-6 text-sm">
          Public URL:{" "}
          <span className="font-mono text-indigo-600">/event/{event.slug}</span>
        </p>
      </div>
    </>
  );
}
