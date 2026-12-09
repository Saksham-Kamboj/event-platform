import Link from "next/link";
import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { TicketCategoryEditor } from "@/components/forms/ticket-category-editor";
import { getOwnedTicketCategories } from "@/server/queries/ticket-categories";
import { routes } from "@/lib/routes";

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
      <Link
        href={routes.dashboard.events.section(eventId, "overview")}
        className="text-sm text-primary hover:underline"
      >
        ← {data.event.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Ticket categories</h1>
      <p className="mt-2 text-muted-foreground">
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
