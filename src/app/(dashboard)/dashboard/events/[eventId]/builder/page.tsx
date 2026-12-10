import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { LandingPageBuilder } from "@/components/landing/landing-page-builder";
import { getOwnedLandingPage } from "@/server/queries/landing-pages";
import { getOwnedEventSetupProgress } from "@/server/queries/event-setup-progress";

/** Renders the builder page component. */
export default async function BuilderPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const [data, progress] = await Promise.all([
    getOwnedLandingPage(eventId),
    getOwnedEventSetupProgress(eventId),
  ]);
  if (!data || !progress) notFound();
  return (
    <EventSetupFlow
      eventId={eventId}
      currentStep="landing"
      progress={progress}
      hideFooter
    >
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
