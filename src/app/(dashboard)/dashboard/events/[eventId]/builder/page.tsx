import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { LandingPageBuilder } from "@/components/landing/landing-page-builder";
import { getOwnedLandingPage } from "@/server/queries/landing-pages";

/** Renders the builder page component. */
export default async function BuilderPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const data = await getOwnedLandingPage(eventId);
  if (!data) notFound();
  return (
    <EventSetupFlow eventId={eventId} currentStep="landing" hideFooter>
      <div className="mt-4">
        <LandingPageBuilder
          eventId={data.eventId}
          event={data.event}
          initialPage={data.landingPage}
          tickets={data.tickets}
          fields={data.fields}
        />
      </div>
    </EventSetupFlow>
  );
}
