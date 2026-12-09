import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnedEvent } from "@/server/queries/events";
import { connectDB } from "@/lib/db";
import { RegistrationModel } from "@/models/registration";
import { formatDate } from "@/lib/utils";
import { CommonTable } from "@/components/shared/common-table";

type Participant = {
  id: string;
  name: string;
  email: string;
  phone: string;
  registrationCode: string;
  createdAt: Date;
};

export default async function ParticipantsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();
  await connectDB();
  const people = await RegistrationModel.find({ eventId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  const participants: Participant[] = people.map((person) => ({
    id: person._id.toString(),
    name: person.name,
    email: person.email,
    phone: person.phone,
    registrationCode: person.registrationCode,
    createdAt: person.createdAt,
  }));

  return (
    <>
      <Link
        href={`/dashboard/events/${eventId}/overview`}
        className="text-sm text-indigo-600"
      >
        ← {event.name}
      </Link>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Participants</h1>
          <p className="mt-2 text-slate-500">
            {people.length} recent registrations
          </p>
        </div>
        <a
          className="btn btn-primary"
          href={`/api/events/${eventId}/participants/export`}
        >
          Export CSV
        </a>
      </div>
      <div className="mt-7">
        <CommonTable
          rows={participants}
          getRowKey={(participant) => participant.id}
          columns={[
            {
              id: "participant",
              header: "Participant",
              cell: (participant) => participant.name,
              cellClassName: "font-semibold",
            },
            {
              id: "email",
              header: "Email",
              cell: (participant) => participant.email,
            },
            {
              id: "phone",
              header: "Phone",
              cell: (participant) => participant.phone,
            },
            {
              id: "registration",
              header: "Registration ID",
              cell: (participant) => participant.registrationCode,
              cellClassName: "font-mono text-xs",
            },
            {
              id: "date",
              header: "Date",
              cell: (participant) => formatDate(participant.createdAt),
              cellClassName: "text-muted-foreground",
            },
          ]}
          emptyMessage="No participants yet."
        />
      </div>
    </>
  );
}
