import Link from "next/link";
import {
  CalendarDays,
  Users,
  Ticket,
  Plus,
  ArrowUpRight,
  Clock3,
} from "lucide-react";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { formatDate } from "@/lib/utils";
export default async function DashboardPage() {
  const session = await auth();
  await connectDB();
  const orgId = session?.user?.orgId;
  const events = await EventModel.find({ organizationId: orgId })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();
  const eventIds = events.map((e) => e._id);
  const [totalEvents, activeEvents, totalRegistrations, recent] =
    await Promise.all([
      EventModel.countDocuments({ organizationId: orgId }),
      EventModel.countDocuments({ organizationId: orgId, status: "PUBLISHED" }),
      RegistrationModel.countDocuments({
        eventId: {
          $in: await EventModel.find({ organizationId: orgId }).distinct("_id"),
        },
      }),
      RegistrationModel.find({ eventId: { $in: eventIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("eventId", "name")
        .lean(),
    ]);
  const stats = [
    { label: "Total events", value: totalEvents, icon: CalendarDays },
    { label: "Published events", value: activeEvents, icon: Ticket },
    { label: "Registrations", value: totalRegistrations, icon: Users },
  ];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Here’s what’s happening</p>
          <h1 className="mt-1 text-3xl font-bold">
            Good to see you, {session?.user?.name?.split(" ")[0] ?? "there"}.
          </h1>
        </div>
        <Link href="/dashboard/events/new" className="btn btn-primary">
          <Plus size={17} /> Create event
        </Link>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{label}</span>
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <Icon size={18} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold">
              {value.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-9 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="surface p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold">Your events</h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage and track your events
              </p>
            </div>
            <Link
              href="/dashboard/events/new"
              className="text-sm font-semibold text-indigo-600"
            >
              Create new
            </Link>
          </div>
          {events.length === 0 ? (
            <div className="py-14 text-center">
              <CalendarDays className="mx-auto text-slate-300" size={34} />
              <h3 className="mt-3 font-semibold">No events yet</h3>
              <p className="mt-1 text-sm text-slate-500">
                Your next great event starts here.
              </p>
              <Link
                href="/dashboard/events/new"
                className="btn btn-primary mt-4"
              >
                Create your first event
              </Link>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-slate-100">
              {events.map((event) => (
                <div
                  key={String(event._id)}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{event.name}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays size={13} />
                      {formatDate(event.date)} · {event.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${event.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                    >
                      {event.status}
                    </span>
                    <Link
                      href={`/dashboard/events/${event._id}/overview`}
                      aria-label={`Open ${event.name}`}
                    >
                      <ArrowUpRight size={17} className="text-slate-400" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="surface p-5">
          <h2 className="font-bold">Recent registrations</h2>
          <p className="mt-1 text-sm text-slate-500">
            Latest attendee activity
          </p>
          {recent.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Registrations will appear here.
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {recent.map((item) => (
                <div key={String(item._id)} className="flex items-start gap-3">
                  <div className="rounded-full bg-indigo-50 p-2 text-indigo-600">
                    <Users size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {item.email}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                      <Clock3 size={12} />
                      {formatDate(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
