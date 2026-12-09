import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnedEvent } from "@/server/queries/events";
import { connectDB } from "@/lib/db";
import { TicketCategoryModel } from "@/models/ticket-category";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
export default async function TicketsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();
  await connectDB();
  const tickets = await TicketCategoryModel.find({ eventId })
    .sort({ order: 1 })
    .lean();
  return (
    <EventSetupFlow eventId={eventId} currentStep="tickets">
      <Link
        href={`/dashboard/events/${eventId}/overview`}
        className="text-sm text-indigo-600"
      >
        ← {event.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Ticket categories</h1>
      <p className="mt-2 text-slate-500">
        All tickets are free. Set category quantities and manage capacity.
      </p>
      <div className="surface mt-7 p-6">
        <h2 className="font-bold">Your ticket types</h2>
        {tickets.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No ticket categories added yet. Add a General Admission category to
            get started.
          </p>
        ) : (
          tickets.map((t) => (
            <div
              key={String(t._id)}
              className="flex justify-between border-b border-slate-100 py-4"
            >
              <span className="font-semibold">{t.name}</span>
              <span className="text-sm text-slate-500">
                {t.soldCount} / {t.quantity} sold
              </span>
            </div>
          ))
        )}
        <p className="mt-4 text-xs text-amber-700">
          Ticket category creation and editing are not yet wired in this
          starter.
        </p>
      </div>
    </EventSetupFlow>
  );
}
