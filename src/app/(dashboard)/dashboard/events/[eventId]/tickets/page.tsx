import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { TicketCategoryEditor } from "@/components/forms/ticket-category-editor";
import { getOwnedTicketCategories } from "@/server/queries/ticket-categories";
import { getOwnedEventSetupProgress } from "@/server/queries/event-setup-progress";
import { routes } from "@/lib/routes";

/** Renders the tickets page component. */
export default async function TicketsPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const [data, progress] = await Promise.all([
    getOwnedTicketCategories(eventId),
    getOwnedEventSetupProgress(eventId),
  ]);
  if (!data || !progress) notFound();

  return (
    <EventSetupFlow eventId={eventId} currentStep="tickets" progress={progress}>
      <div className="mt-4">
        <TicketCategoryEditor
          eventId={data.event.id}
          backHref={routes.dashboard.events.section(eventId, "overview")}
          backLabel={`Back to ${data.event.name}`}
          categories={data.categories}
          maxRegistrations={data.event.maxRegistrations}
          registrationCount={data.event.registrationCount}
        />
      </div>
    </EventSetupFlow>
  );
}
