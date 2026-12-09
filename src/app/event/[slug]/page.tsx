import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarDays, ExternalLink, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { TicketCategoryModel } from "@/models/ticket-category";
import { LandingPageModel } from "@/models/landing-page";
import { RegistrationForm } from "@/components/forms/registration-form";
import { formatDate } from "@/lib/utils";
export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connectDB();
  const event = await EventModel.findOne({ slug, status: "PUBLISHED" }).lean();
  if (!event) notFound();
  const [tickets, landing] = await Promise.all([
    TicketCategoryModel.find({ eventId: event._id }).sort({ order: 1 }).lean(),
    LandingPageModel.findOne({ eventId: event._id }).lean(),
  ]);
  const ticketData = tickets
    .map((t) => ({
      id: String(t._id),
      name: t.name,
      remaining: Math.max(0, t.quantity - t.soldCount),
    }))
    .filter((t) => t.remaining > 0);
  const seats = event.maxRegistrations
    ? Math.max(0, event.maxRegistrations - event.registrationCount)
    : null;
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-slate-100 px-6 py-5">
        <div className="mx-auto flex max-w-6xl items-center gap-3 font-bold">
          {event.logoUrl && (
            <Image
              src={event.logoUrl}
              alt={`${event.name} logo`}
              width={40}
              height={40}
              unoptimized
              className="size-10 rounded-lg object-cover"
            />
          )}
          {event.name}
        </div>
      </header>
      <section className="relative isolate overflow-hidden bg-linear-to-br from-indigo-800 via-violet-800 to-slate-900 px-6 py-20 text-white">
        {event.bannerUrl && (
          <>
            <Image
              src={event.bannerUrl}
              alt=""
              fill
              priority
              unoptimized
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-br from-indigo-950/90 via-violet-900/80 to-slate-950/90"
            />
          </>
        )}
        <div className="relative mx-auto max-w-6xl">
          <span className="rounded-md bg-white/15 px-3 py-1 text-xs font-semibold">
            {event.category}
          </span>
          <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            {landing?.headline || event.name}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-indigo-100">
            {landing?.subheading || event.description}
          </p>
          <div className="mt-8 flex flex-wrap gap-5 text-sm text-indigo-100">
            <span className="flex items-center gap-2">
              <CalendarDays size={17} />
              {formatDate(event.date)} · {event.startTime}
            </span>
            <span className="flex items-center gap-2">
              <MapPin size={17} />
              {event.mode === "ONLINE" ? "Online event" : event.venue}
            </span>
            {seats !== null && (
              <span className="flex items-center gap-2">
                <Users size={17} />
                {seats} seats remaining
              </span>
            )}
          </div>
          {event.mode === "ONLINE" && event.meetingLink && (
            <Link
              href={event.meetingLink}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-900 hover:bg-indigo-50"
            >
              Open meeting link
              <ExternalLink aria-hidden="true" size={15} />
            </Link>
          )}
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-14 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <div>
            <h2 className="text-2xl font-bold">About the event</h2>
            <p className="mt-4 whitespace-pre-line leading-8 text-slate-600">
              {event.description}
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-bold">Event details</h2>
            <div className="mt-4 rounded-xl border border-slate-200 p-5">
              <p className="font-semibold">{formatDate(event.date)}</p>
              <p className="mt-1 text-sm text-slate-500">
                {event.startTime} – {event.endTime}
              </p>
              <p className="mt-3 text-sm text-slate-600">
                {event.mode === "ONLINE" ? "Online event" : event.venue}
              </p>
              {event.mode === "ONLINE" && event.meetingLink && (
                <Link
                  href={event.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline"
                >
                  Open meeting link
                  <ExternalLink aria-hidden="true" size={14} />
                </Link>
              )}
            </div>
          </div>
          {event.galleryImages?.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold">Event gallery</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {event.galleryImages.map((imageUrl: string, index: number) => (
                  <div
                    key={`${imageUrl}-${index}`}
                    className="relative aspect-video overflow-hidden rounded-lg border border-slate-200"
                  >
                    <Image
                      src={imageUrl}
                      alt={`${event.name} gallery image ${index + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          {event.promotionalVideoUrl && (
            <div>
              <h2 className="text-2xl font-bold">Promotional video</h2>
              <Link
                href={event.promotionalVideoUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline"
              >
                Watch event video
                <ExternalLink aria-hidden="true" size={14} />
              </Link>
            </div>
          )}
        </div>
        <aside
          id="register"
          className="h-fit rounded-2xl border border-slate-200 p-6 shadow-lg shadow-slate-100"
        >
          <h2 className="text-xl font-bold">Register for free</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">
            Save your spot at {event.name}.
          </p>
          {seats === 0 ? (
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              This event is sold out.
            </p>
          ) : (
            <RegistrationForm slug={slug} tickets={ticketData} />
          )}
        </aside>
      </section>
      <footer className="border-t border-slate-100 px-6 py-8 text-center text-xs text-slate-400">
        Powered by Gatherly
      </footer>
    </main>
  );
}
