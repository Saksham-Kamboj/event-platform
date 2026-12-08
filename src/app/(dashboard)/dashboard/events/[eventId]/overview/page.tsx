import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Users, Ticket, ExternalLink } from "lucide-react";
import { getOwnedEvent } from "@/server/queries/events";
import { connectDB } from "@/lib/db";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { formatDate } from "@/lib/utils";
export default async function EventOverview({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await getOwnedEvent(eventId);
  if (!event) notFound();
  await connectDB();
  const [registrations, tickets] = await Promise.all([
    RegistrationModel.countDocuments({ eventId }),
    TicketCategoryModel.find({ eventId }).sort({ order: 1 }).lean(),
  ]);
  const tabs = [
    "overview",
    "builder",
    "form",
    "tickets",
    "participants",
    "settings",
  ];
  return (
    <>
      <Link href="/dashboard" className="text-sm text-indigo-600">
        ← All events
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {event.status}
          </span>
          <h1 className="mt-3 text-3xl font-bold">{event.name}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {formatDate(event.date)} · {event.startTime} · {event.mode}
          </p>
        </div>
        <Link
          href={`/event/${event.slug}`}
          target="_blank"
          className="btn btn-secondary"
        >
          Preview public page <ExternalLink size={15} />
        </Link>
      </div>
      <nav className="mt-7 flex gap-5 overflow-x-auto border-b border-slate-200 text-sm">
        {tabs.map((tab) => (
          <Link
            key={tab}
            href={`/dashboard/events/${eventId}/${tab}`}
            className={`border-b-2 pb-3 capitalize ${tab === "overview" ? "border-indigo-600 font-semibold text-indigo-600" : "border-transparent text-slate-500"}`}
          >
            {tab}
          </Link>
        ))}
      </nav>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Registrations", value: registrations, icon: Users },
          { label: "Ticket categories", value: tickets.length, icon: Ticket },
          {
            label: "Capacity",
            value: event.maxRegistrations ?? "Unlimited",
            icon: CalendarDays,
          },
        ].map(({ label, value, icon: Icon }) => (
          <div className="surface p-5" key={label}>
            <Icon className="text-indigo-600" size={19} />
            <p className="mt-3 text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="surface mt-6 p-6">
        <h2 className="font-bold">Next steps</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            {
              name: "Design your landing page",
              desc: "Add sections, choose colors and preview your event.",
              href: "builder",
            },
            {
              name: "Build your registration form",
              desc: "Choose the information you need from attendees.",
              href: "form",
            },
            {
              name: "Set up ticket categories",
              desc: "Define ticket types and capacity.",
              href: "tickets",
            },
            {
              name: "Manage participants",
              desc: "Review registrations and export attendee data.",
              href: "participants",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={`/dashboard/events/${eventId}/${item.href}`}
              className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300"
            >
              <p className="font-semibold">{item.name} →</p>
              <p className="mt-1 text-sm text-slate-500">{item.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
