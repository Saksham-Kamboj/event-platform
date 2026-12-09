import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { TicketCategoryEditor } from "@/components/forms/ticket-category-editor";
import { getOwnedTicketCategories } from "@/server/queries/ticket-categories";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

export default async function TicketsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const data = await getOwnedTicketCategories(eventId);
  if (!data) notFound();

  return (
    <EventSetupFlow eventId={eventId} currentStep="tickets">
      <div className="mt-4 flex items-center gap-2">
        <BackIconLink
          href={routes.dashboard.events.section(eventId, "overview")}
          label={`Back to ${data.event.name}`}
        />
        <h1 className="text-3xl font-bold">Ticket categories</h1>
      </div>
      <p className="mt-1 text-muted-foreground">
        Create free ticket types and set how many seats are available in each.
      </p>
      <div className="mt-7">
        <TicketCategoryEditor
          eventId={data.event.id}
          categories={data.categories}
          maxRegistrations={data.event.maxRegistrations}
          registrationCount={data.event.registrationCount}
        />
      </div>
    </EventSetupFlow>
  );
}
