import { notFound } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LandingPageRenderer } from "@/components/landing/landing-page-renderer";
import { RegistrationForm } from "@/components/forms/registration-form";
import { routes } from "@/lib/routes";
import { getPublicLandingPage } from "@/server/queries/landing-pages";

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicLandingPage(slug);
  if (!data) notFound();

  return (
    <LandingPageRenderer
      event={data.event}
      landingPage={data.landingPage}
      backHref={routes.home}
      backLabel="Back to events"
      registrationPanel={
        <aside id="register" className="h-fit">
          <Card>
            <CardHeader>
              <CardTitle>
                {data.event.status === "CLOSED"
                  ? "Registration closed"
                  : "Register for free"}
              </CardTitle>
              <CardDescription>
                {data.event.status === "CLOSED"
                  ? `Registrations for ${data.event.name} are closed.`
                  : `Save your spot at ${data.event.name}.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.event.status === "CLOSED" ? (
                <p className="rounded-md bg-muted p-4 text-sm text-muted-foreground">
                  This event is no longer accepting registrations.
                </p>
              ) : data.event.remainingSeats === 0 ||
                data.tickets.length === 0 ? (
                <p className="rounded-md bg-muted p-4 text-sm text-muted-foreground">
                  Registration is not available for this event.
                </p>
              ) : (
                <RegistrationForm
                  slug={slug}
                  tickets={data.tickets}
                  fields={data.fields}
                />
              )}
            </CardContent>
          </Card>
        </aside>
      }
    />
  );
}
