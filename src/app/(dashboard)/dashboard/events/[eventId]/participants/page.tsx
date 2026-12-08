import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnedEvent } from "@/server/queries/events";
import { connectDB } from "@/lib/db";
import { RegistrationModel } from "@/models/registration";
import { formatDate } from "@/lib/utils";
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
      <div className="surface mt-7 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Participant</th>
              <th className="p-4">Email</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Registration ID</th>
              <th className="p-4">Date</th>
            </tr>
          </thead>
          <tbody>
            {people.map((p) => (
              <tr key={String(p._id)} className="border-t border-slate-100">
                <td className="p-4 font-semibold">{p.name}</td>
                <td className="p-4">{p.email}</td>
                <td className="p-4">{p.phone}</td>
                <td className="p-4 font-mono text-xs">{p.registrationCode}</td>
                <td className="p-4 text-slate-500">
                  {formatDate(p.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {people.length === 0 && (
          <p className="p-10 text-center text-sm text-slate-500">
            No participants yet.
          </p>
        )}
      </div>
    </>
  );
}
