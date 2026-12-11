import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Ticket } from "lucide-react";
import { OrganizationIdentity } from "@/components/dashboard/organization-identity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  isCloudinaryUrl,
  withCloudinaryTransforms,
} from "@/lib/cloudinary-url";
import { formatDate, formatTime } from "@/lib/utils";
import { routes } from "@/lib/routes";
import type { getPublishedEvents } from "@/server/queries/public-events";

type PublishedEvent = Awaited<ReturnType<typeof getPublishedEvents>>[number];

/** Renders the showcase card body component. */
function ShowcaseCardBody({
  badge,
  title,
  description,
  dateLabel,
  locationLabel,
}: Readonly<{
  badge: string;
  title: string;
  description: string;
  dateLabel: string;
  locationLabel: string;
}>) {
  return (
    <>
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950/80 via-slate-950/20 to-transparent"
      />
      <Badge className="mb-2 w-fit" variant="secondary">
        {badge}
      </Badge>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 line-clamp-2 text-sm text-white/85">{description}</p>
      <span className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="flex items-center gap-2">
          <CalendarDays aria-hidden="true" className="size-4" />
          {dateLabel}
        </span>
        <span className="flex items-center gap-2">
          <MapPin aria-hidden="true" className="size-4" />
          {locationLabel}
        </span>
      </span>
    </>
  );
}

/** Renders the published event showcase component. */
export function PublishedEventShowcase({
  events,
}: Readonly<{
  events: PublishedEvent[];
}>) {
  const event = events[0];
  const cardClassName =
    "relative isolate flex min-h-64 flex-col justify-end overflow-hidden rounded-md bg-linear-to-br from-primary to-chart-5 p-4 text-primary-foreground";

  return (
    <Card className="gap-3 p-4 shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between gap-3 p-0">
        <div>
          <p className="text-xs text-muted-foreground">PUBLIC EVENTS</p>
          <p className="mt-1 font-semibold">Find your next event</p>
        </div>
        <Badge variant={event ? "success" : "secondary"}>
          {events.length} published
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-3 p-0">
        {event ? (
          <Link
            href={routes.public.event(event.slug)}
            className={`group ${cardClassName}`}
          >
            {event.bannerUrl && (
              <Image
                src={withCloudinaryTransforms(event.bannerUrl, {
                  width: 960,
                  crop: "limit",
                })}
                alt=""
                fill
                priority
                unoptimized={isCloudinaryUrl(event.bannerUrl)}
                sizes="(max-width: 1024px) 100vw, 36rem"
                className="-z-10 object-cover transition-transform group-hover:scale-105"
              />
            )}
            <ShowcaseCardBody
              badge={event.category}
              title={event.name}
              description={event.description}
              dateLabel={`${formatDate(event.date)} · ${formatTime(event.startTime)}`}
              locationLabel={event.mode === "ONLINE" ? "Online" : event.venue}
            />
          </Link>
        ) : (
          <div className={cardClassName}>
            <ShowcaseCardBody
              badge="Sample preview"
              title="Your published event"
              description="Publish an event from your workspace to showcase its banner, schedule, and free registration link right here."
              dateLabel="Event date · IST"
              locationLabel="Venue or online link"
            />
          </div>
        )}
        <p className="text-center text-sm text-muted-foreground">
          {event
            ? "Registration is open to everyone—no account required."
            : "No published events yet — publish an event to go live here."}
        </p>
      </CardContent>
    </Card>
  );
}

/** Renders the published events section component. */
export function PublishedEventsSection({
  events,
}: Readonly<{
  events: PublishedEvent[];
}>) {
  if (!events.length) return null;

  return (
    <section
      id="events"
      aria-labelledby="published-events-title"
      className="border-t border-border bg-muted/40 py-8"
    >
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">
              Open to everyone
            </p>
            <h2 id="published-events-title" className="mt-1 text-2xl font-bold">
              Published events
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            {events.length} {events.length === 1 ? "event" : "events"}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Card key={event.id} className="gap-3 overflow-hidden p-0">
              <Link
                href={routes.public.event(event.slug)}
                className="group relative block aspect-video overflow-hidden bg-linear-to-br from-primary/20 to-chart-5/30"
                aria-label={`View ${event.name} and register`}
              >
                {event.bannerUrl ? (
                  <Image
                    src={withCloudinaryTransforms(event.bannerUrl, {
                      width: 720,
                      crop: "limit",
                    })}
                    alt={`${event.name} banner`}
                    fill
                    unoptimized={isCloudinaryUrl(event.bannerUrl)}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-primary">
                    <Ticket aria-hidden="true" className="size-10" />
                  </div>
                )}
                <Badge className="absolute left-3 top-3" variant="secondary">
                  {event.category}
                </Badge>
              </Link>
              <CardHeader className="gap-2 px-4 py-0">
                <h3 className="line-clamp-2 text-lg font-semibold">
                  {event.name}
                </h3>
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {event.description}
                </p>
              </CardHeader>
              <CardContent className="grid gap-3 px-4 pb-4 pt-0 mt-auto">
                <div className="grid gap-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <CalendarDays aria-hidden="true" className="size-4" />
                    {formatDate(event.date)} · {formatTime(event.startTime)}
                  </span>
                  <span className="flex items-center gap-2">
                    <MapPin aria-hidden="true" className="size-4" />
                    {event.mode === "ONLINE" ? "Online event" : event.venue}
                  </span>
                </div>
                <OrganizationIdentity
                  name={event.organization.name}
                  email={event.organization.email}
                  logoUrl={event.organization.logoUrl}
                  density="compact"
                  className="min-w-0 border-t border-border pt-3"
                />
                <Button asChild className="w-full" size="sm">
                  <Link href={routes.public.event(event.slug)}>
                    View event and register
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
