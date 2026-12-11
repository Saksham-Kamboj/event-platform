import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import { CheckCircle2, CircleX, Download } from "lucide-react";
import QRCode from "qrcode";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { OrganizationModel } from "@/models/organization";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { PrintTicketButton } from "@/components/public-event/print-ticket-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { routes } from "@/lib/routes";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";

/** Loads and renders the registration success ticket inside a Suspense boundary. */
async function SuccessContent({
  params,
}: Readonly<{
  params: Promise<{ slug: string; code: string }>;
}>) {
  await connection();
  const { slug, code } = await params;
  await connectDB();
  const event = await EventModel.findOne({ slug }).lean();
  if (!event) notFound();
  const registration = await RegistrationModel.findOne({
    eventId: event._id,
    registrationCode: code,
  }).lean();
  if (!registration) notFound();

  const [ticket, organization, qrCode] = await Promise.all([
    TicketCategoryModel.findOne({
      _id: registration.ticketCategoryId,
      eventId: event._id,
    })
      .select("name")
      .lean(),
    OrganizationModel.findById(event.organizationId)
      .select("name email logoUrl")
      .lean(),
    QRCode.toDataURL(registration.registrationCode, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 220,
    }),
  ]);

  const emailMessages: Record<string, string> = {
    SENT: "Confirmation email sent.",
    NOT_CONFIGURED:
      "Email delivery is not configured. Keep your registration ID.",
    FAILED: "We couldn't send a confirmation email. Keep your registration ID.",
  };
  const emailMessage =
    emailMessages[registration.confirmationEmailStatus] ??
    "Email delivery status is unavailable. Keep your registration ID.";
  const isCancelled = event.status === "CANCELLED";
  const StatusIcon = isCancelled ? CircleX : CheckCircle2;
  const organizationName = organization?.name ?? event.organizerName;
  let locationLabel = event.venue || "Venue to be announced";
  if (event.mode === "ONLINE") {
    locationLabel = "Online event";
    if (event.meetingLink) locationLabel = `Online · ${event.meetingLink}`;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-3 print:min-h-0 print:bg-white print:p-0">
      <Card className="w-full max-w-3xl gap-3 py-4 print:shadow-none">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b px-5 pb-3">
          <div className="flex items-center gap-3">
            <StatusIcon
              aria-hidden="true"
              className={`size-8 shrink-0 ${isCancelled ? "text-destructive" : "text-primary"}`}
            />
            <div>
              <CardTitle className="text-xl">
                {isCancelled ? "Event cancelled" : "You’re registered!"}
              </CardTitle>
              <CardDescription>
                {isCancelled
                  ? `${event.name} has been cancelled.`
                  : `Your spot for ${event.name} is confirmed.`}
              </CardDescription>
            </div>
          </div>
          {ticket && <Badge variant="secondary">{ticket.name}</Badge>}
        </CardHeader>

        <CardContent className="space-y-3 px-5">
          <div
            className={`grid gap-3 ${isCancelled ? "" : "md:grid-cols-[1.45fr_1fr]"}`}
          >
            <div className="flex flex-col justify-between gap-2.5 rounded-md border bg-muted/40 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Registration ID
                  </p>
                  <p className="break-all font-mono text-lg font-bold">
                    {registration.registrationCode}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">{emailMessage}</p>
              </div>

              <dl className="grid grid-cols-1 gap-x-3 gap-y-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Event</dt>
                  <dd className="font-medium text-foreground">
                    {event.name} ({event.category})
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Organized by</dt>
                  <dd className="font-medium text-foreground">
                    {organizationName}
                    {event.organizerName &&
                    event.organizerName !== organizationName
                      ? ` · ${event.organizerName}`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Date &amp; time</dt>
                  <dd className="font-medium text-foreground">
                    {formatDate(event.date)} · {formatTime(event.startTime)} –{" "}
                    {formatTime(event.endTime)} IST
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">
                    {event.mode === "ONLINE" ? "Mode / link" : "Venue"}
                  </dt>
                  <dd className="wrap-break-word font-medium text-foreground">
                    {locationLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Attendee</dt>
                  <dd className="wrap-break-word font-medium text-foreground">
                    {registration.name} · {registration.phone}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Attendee email</dt>
                  <dd className="break-all font-medium text-foreground">
                    {registration.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Organizer contact</dt>
                  <dd className="break-all font-medium text-foreground">
                    {event.contactEmail} · {event.contactPhone}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Registered on</dt>
                  <dd className="font-medium text-foreground">
                    {formatDateTime(registration.createdAt)} IST
                  </dd>
                </div>
              </dl>
            </div>

            {!isCancelled && (
              <div className="flex flex-col items-center justify-center gap-2 rounded-md border p-3 text-center">
                <h2 className="text-sm font-semibold">QR ticket</h2>
                <Image
                  src={qrCode}
                  width={156}
                  height={156}
                  alt={`QR code for registration ${registration.registrationCode}`}
                  unoptimized
                />
                <p className="text-xs text-muted-foreground">
                  Scan at check-in to read your registration ID.
                </p>
                <div className="flex flex-wrap justify-center gap-2 print:hidden">
                  <Button asChild variant="outline" size="sm">
                    <a
                      href={qrCode}
                      download={`ticket-${registration.registrationCode}.png`}
                    >
                      <Download aria-hidden="true" />
                      Download QR
                    </a>
                  </Button>
                  <PrintTicketButton />
                </div>
              </div>
            )}
          </div>

          {isCancelled && (
            <Alert variant="destructive">
              <AlertDescription>
                This registration is retained for your records, but the ticket
                is no longer valid.
              </AlertDescription>
            </Alert>
          )}

          {(event.status === "PUBLISHED" || event.status === "CLOSED") && (
            <div className="print:hidden">
              <Button asChild size="sm" className="w-full">
                <Link href={routes.public.event(slug)}>Back to event</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

/** Renders the success page component. */
export default function SuccessPage({
  params,
}: Readonly<{
  params: Promise<{ slug: string; code: string }>;
}>) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-3">
          <Skeleton className="h-96 w-full max-w-3xl" />
        </main>
      }
    >
      <SuccessContent params={params} />
    </Suspense>
  );
}
