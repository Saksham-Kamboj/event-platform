import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { CheckCircle2, CircleX } from "lucide-react";
import QRCode from "qrcode";
import { connectDB } from "@/lib/db";
import { RegistrationModel } from "@/models/registration";
import { EventModel } from "@/models/event";
import { TicketCategoryModel } from "@/models/ticket-category";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { routes } from "@/lib/routes";

export default async function SuccessPage({
  params,
}: {
  params: Promise<{ slug: string; code: string }>;
}) {
  const { slug, code } = await params;
  await connectDB();
  const event = await EventModel.findOne({ slug }).lean();
  if (!event) notFound();
  const registration = await RegistrationModel.findOne({
    eventId: event._id,
    registrationCode: code,
  }).lean();
  if (!registration) notFound();

  const [ticket, qrCode] = await Promise.all([
    TicketCategoryModel.findOne({
      _id: registration.ticketCategoryId,
      eventId: event._id,
    })
      .select("name")
      .lean(),
    QRCode.toDataURL(registration.registrationCode, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 240,
    }),
  ]);
  const emailMessage =
    registration.confirmationEmailStatus === "SENT"
      ? "A confirmation email was sent."
      : registration.confirmationEmailStatus === "NOT_CONFIGURED"
        ? "Email delivery is not configured. Keep your registration ID."
        : registration.confirmationEmailStatus === "FAILED"
          ? "We couldn't send a confirmation email. Keep your registration ID."
          : "Email delivery status is unavailable. Keep your registration ID.";
  const isCancelled = event.status === "CANCELLED";
  const StatusIcon = isCancelled ? CircleX : CheckCircle2;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-5 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader className="items-center text-center">
          <StatusIcon
            aria-hidden="true"
            className={`size-12 ${isCancelled ? "text-destructive" : "text-primary"}`}
          />
          <CardTitle className="text-2xl">
            {isCancelled ? "Event cancelled" : "You’re registered!"}
          </CardTitle>
          <CardDescription>
            {isCancelled
              ? `${event.name} has been cancelled.`
              : `Your spot for ${event.name} is confirmed.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-md bg-muted p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Registration ID
            </p>
            <p className="mt-2 break-all font-mono text-xl font-bold">
              {registration.registrationCode}
            </p>
            {ticket && (
              <p className="mt-2 text-sm text-muted-foreground">
                Ticket: {ticket.name}
              </p>
            )}
            <p className="mt-3 text-sm text-muted-foreground">{emailMessage}</p>
          </div>
          {isCancelled ? (
            <Alert variant="destructive">
              <AlertDescription>
                This registration is retained for your records, but the ticket
                is no longer valid.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-md border p-5 text-center">
              <h2 className="font-semibold">QR ticket</h2>
              <Image
                src={qrCode}
                width={240}
                height={240}
                alt={`QR code for registration ${registration.registrationCode}`}
                unoptimized
              />
              <p className="text-sm text-muted-foreground">
                Scan to read your registration ID.
              </p>
              <Button asChild variant="outline">
                <a
                  href={qrCode}
                  download={`ticket-${registration.registrationCode}.png`}
                >
                  Download QR ticket
                </a>
              </Button>
            </div>
          )}
          {(event.status === "PUBLISHED" || event.status === "CLOSED") && (
            <Button asChild className="w-full">
              <Link href={routes.public.event(slug)}>Back to event</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
