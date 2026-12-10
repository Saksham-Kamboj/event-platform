import Image from "next/image";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { getEventParticipantDetails } from "@/server/queries/event-management";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

/** Renders the participant details page component. */
export default async function ParticipantDetailsPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string; registrationId: string }>;
}>) {
  const { eventId, registrationId } = await params;
  const data = await getEventParticipantDetails(eventId, registrationId);
  if (!data) notFound();

  return (
    <>
      <div className="flex items-start gap-2">
        <BackIconLink
          href={routes.dashboard.events.participants(eventId)}
          label="Back to participants"
        />
        <div>
          <h1 className="text-3xl font-bold">Participant details</h1>
          <p className="mt-1 text-muted-foreground">{data.event.name}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{data.participant.name}</CardTitle>
                <CardDescription>
                  Registered {formatDateTime(data.participant.createdAt)} IST
                </CardDescription>
              </div>
              <Badge variant="secondary">
                {data.participant.ticketCategory}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Email</dt>
                <dd className="mt-1 break-all font-medium">
                  {data.participant.email}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Phone</dt>
                <dd className="mt-1 font-medium">{data.participant.phone}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">
                  Ticket number / Registration ID
                </dt>
                <dd className="mt-1 break-all font-mono font-medium">
                  {data.participant.registrationCode}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">
                  Event schedule
                </dt>
                <dd className="mt-1 font-medium">
                  {formatDate(data.event.date)} ·{" "}
                  {formatTime(data.event.startTime)} –{" "}
                  {formatTime(data.event.endTime)} IST
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-sm text-muted-foreground">Location</dt>
                <dd className="mt-1 wrap-break-word font-medium">
                  {data.event.location}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>QR ticket</CardTitle>
            <CardDescription>
              Check-in pass for {data.participant.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <Image
              src={data.participant.qrCode}
              width={168}
              height={168}
              alt={`QR code for ${data.participant.registrationCode}`}
              unoptimized
            />
            <p className="font-mono text-xs font-semibold">
              {data.participant.registrationCode}
            </p>
            <Button asChild variant="outline" size="sm">
              <a
                href={data.participant.qrCode}
                download={`ticket-${data.participant.registrationCode}.png`}
              >
                <Download aria-hidden="true" />
                Download QR ticket
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Registration answers</CardTitle>
          <CardDescription>
            Custom fields submitted by this participant.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.answers.length ? (
            <dl className="grid gap-4 sm:grid-cols-2">
              {data.answers.map((answer) => (
                <div key={answer.key} className="min-w-0 rounded-md border p-4">
                  <dt className="text-sm text-muted-foreground">
                    {answer.label}
                  </dt>
                  <dd className="mt-2 wrap-break-word font-medium">
                    {answer.fileUrl ? (
                      <a
                        href={answer.fileUrl}
                        className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                      >
                        Download uploaded file
                      </a>
                    ) : (
                      answer.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">
              No custom fields were included in this registration form.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
