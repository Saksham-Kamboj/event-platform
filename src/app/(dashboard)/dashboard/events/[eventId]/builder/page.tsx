import { notFound } from "next/navigation";
import Link from "next/link";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { LandingPageBuilder } from "@/components/landing/landing-page-builder";
import { getOwnedLandingPage } from "@/server/queries/landing-pages";
import { routes } from "@/lib/routes";
export default async function BuilderPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const data = await getOwnedLandingPage(eventId);
  if (!data) notFound();
  return (
    <EventSetupFlow eventId={eventId} currentStep="landing">
      <Link
        href={routes.dashboard.events.section(eventId, "overview")}
        className="text-sm text-indigo-600"
      >
        ← {data.event.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Landing page builder</h1>
      <p className="mt-2 text-slate-500">
        Customize the public event page and preview it as you edit.
      </p>
      <div className="mt-7">
        <LandingPageBuilder
          eventId={data.eventId}
          event={data.event}
          initialPage={data.landingPage}
        />
      </div>
    </EventSetupFlow>
  );
}
