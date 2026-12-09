import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { getEventParticipantDetails } from "@/server/queries/event-management";
import { routes } from "@/lib/routes";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

export default async function ParticipantDetailsPage({
  params,
}: {
  params: Promise<{ eventId: string; registrationId: string }>;
}) {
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

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>{data.participant.name}</CardTitle>
          <CardDescription>
            Registered {formatDate(data.participant.createdAt)}
          </CardDescription>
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
              <dt className="text-sm text-muted-foreground">Registration ID</dt>
              <dd className="mt-1 break-all font-mono font-medium">
                {data.participant.registrationCode}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Ticket category</dt>
              <dd className="mt-1 font-medium">
                {data.participant.ticketCategory}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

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
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                      >
                        View uploaded file
                        <ExternalLink aria-hidden="true" className="size-3.5" />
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
