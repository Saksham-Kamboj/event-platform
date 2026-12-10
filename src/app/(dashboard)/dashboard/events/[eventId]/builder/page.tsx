import { notFound } from "next/navigation";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { LandingPageBuilder } from "@/components/landing/landing-page-builder";
import { getOwnedLandingPage } from "@/server/queries/landing-pages";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";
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
    <EventSetupFlow eventId={eventId} currentStep="landing">
      <div className="mt-4 flex items-center gap-2">
        <BackIconLink
          href={routes.dashboard.events.section(eventId, "overview")}
          label={`Back to ${data.event.name}`}
        />
        <h1 className="text-3xl font-bold">Landing page builder</h1>
      </div>
      <p className="mt-1 text-muted-foreground">
        Customize the public event page and preview it as you edit.
      </p>
      <div className="mt-4">
        <LandingPageBuilder
          eventId={data.eventId}
          event={data.event}
          initialPage={data.landingPage}
        />
      </div>
    </EventSetupFlow>
  );
}
