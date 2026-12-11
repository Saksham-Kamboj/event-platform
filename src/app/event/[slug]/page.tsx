import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CircleX } from "lucide-react";
import PublicEventLoading from "@/app/event/[slug]/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LandingPageRenderer } from "@/components/landing/landing-page-renderer";
import { routes } from "@/lib/routes";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { getPublicLandingPage } from "@/server/queries/landing-pages";

/** Loads and renders the public event page inside a Suspense boundary. */
async function PublicEventContent({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>) {
  await connection();
  const { slug } = await params;
  const data = await getPublicLandingPage(slug);
  if (!data) notFound();

  if (data.cancelled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-8">
        <Card className="w-full max-w-lg">
          <CardHeader className="flex flex-row items-start justify-between gap-3 border-b pb-4">
            <div className="flex items-start gap-3">
              <CircleX
                aria-hidden="true"
                className="mt-0.5 size-7 shrink-0 text-destructive"
              />
              <div>
                <CardTitle className="text-xl">Event cancelled</CardTitle>
                <CardDescription className="mt-1">
                  {data.event.name}
                </CardDescription>
              </div>
            </div>
            <Badge variant="destructive">CANCELLED</Badge>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <p className="text-sm text-muted-foreground">
              This event has been cancelled and is no longer accepting
              registrations. Existing ticket holders can open their confirmation
              link to check the updated status.
            </p>
            <div className="rounded-md bg-muted/60 p-3 text-sm">
              <p className="font-medium text-foreground">
                {formatDate(data.event.date)} ·{" "}
                {formatTime(data.event.startTime)} IST
              </p>
              <p className="mt-1 text-muted-foreground">
                Organized by {data.event.organizerName}
                {data.event.contactEmail ? ` · ${data.event.contactEmail}` : ""}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href={routes.home}>Back to events</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  let registrationMessage: string | undefined;
  if (data.event.status === "CLOSED") {
    registrationMessage = "This event is no longer accepting registrations.";
  } else if (
    data.event.registrationWindowState === "not_open" &&
    data.event.registrationStart
  ) {
    registrationMessage = `Registration opens on ${formatDateTime(data.event.registrationStart)} IST.`;
  } else if (data.event.registrationWindowState === "closed") {
    registrationMessage = "Registration has closed for this event.";
  } else if (data.event.remainingSeats === 0 || data.tickets.length === 0) {
    registrationMessage = "Registration is not available for this event.";
  }

  return (
    <LandingPageRenderer
      event={data.event}
      landingPage={data.landingPage}
      tickets={data.tickets}
      fields={data.fields}
      registrationMessage={registrationMessage}
      backHref={routes.home}
      backLabel="Back to events"
    />
  );
}

/** Renders the public event page component. */
export default function PublicEventPage({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>) {
  return (
    <Suspense fallback={<PublicEventLoading />}>
      <PublicEventContent params={params} />
    </Suspense>
  );
}
