import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { LandingPagePreview } from "@/components/landing/landing-page-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/lib/routes";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { landingSectionLabels } from "@/lib/validations/landing-page";
import { getOwnedEvent } from "@/server/queries/events";
import { getOwnedLandingPage } from "@/server/queries/landing-pages";

/** Renders a labelled detail item inside a review summary grid. */
function ReviewField({
  label,
  value,
}: Readonly<{
  label: string;
  value: string;
}>) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm wrap-break-word">{value || "Not set"}</p>
    </div>
  );
}

/** Renders the final review step page before publishing an event. */
export default async function EventReviewPage({
  params,
}: Readonly<{
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const [event, landingData] = await Promise.all([
    getOwnedEvent(eventId),
    getOwnedLandingPage(eventId),
  ]);
  if (!event || !landingData) notFound();

  const visibleSectionsCount = landingData.landingPage.sections.filter(
    (section) => section.visible,
  ).length;

  return (
    <EventSetupFlow eventId={eventId} currentStep="review">
      <div className="mt-4 space-y-4">
        <EventStepHeader
          backHref={routes.dashboard.events.section(eventId, "overview")}
          backLabel={`Back to ${event.name}`}
          title="Final review"
          description="Check all event details together before publishing."
          actions={
            <>
              <Badge
                variant={event.status === "PUBLISHED" ? "success" : "secondary"}
              >
                {event.status}
              </Badge>
              <LandingPagePreview
                event={landingData.event}
                landingPage={landingData.landingPage}
                tickets={landingData.tickets}
                fields={landingData.fields}
              />
            </>
          }
        />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b pb-3">
            <CardTitle>1. Event details</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href={routes.dashboard.events.section(eventId, "details")}>
                <Pencil aria-hidden="true" />
                Edit
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ReviewField label="Event name" value={event.name} />
              <ReviewField label="Category" value={event.category} />
              <ReviewField
                label="Date & time"
                value={`${formatDate(event.date)} · ${formatTime(event.startTime)} – ${formatTime(event.endTime)}`}
              />
              <ReviewField label="Mode" value={event.mode} />
              <ReviewField
                label={event.mode === "ONLINE" ? "Meeting link" : "Venue"}
                value={
                  event.mode === "ONLINE"
                    ? (event.meetingLink ?? "")
                    : (event.venue ?? "")
                }
              />
              <ReviewField
                label="Organizer"
                value={
                  event.contactEmail
                    ? `${event.organizerName || "Organizer"} (${event.contactEmail})`
                    : (event.organizerName ?? "")
                }
              />
            </div>
            <ReviewField label="Description" value={event.description} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b pb-3">
            <CardTitle>2. Media &amp; capacity</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href={routes.dashboard.events.section(eventId, "media")}>
                <Pencil aria-hidden="true" />
                Edit
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ReviewField
                label="Registration deadline"
                value={
                  event.registrationDeadline
                    ? formatDateTime(event.registrationDeadline)
                    : "Open until event starts"
                }
              />
              <ReviewField
                label="Max registrations"
                value={
                  event.maxRegistrations !== undefined &&
                  event.maxRegistrations !== null
                    ? String(event.maxRegistrations)
                    : "Unlimited"
                }
              />
              <ReviewField
                label="Promotional video"
                value={event.promotionalVideoUrl ?? "Not set"}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Banner image
                </p>
                {event.bannerUrl ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-md border bg-muted">
                    <Image
                      src={event.bannerUrl}
                      alt={`${event.name} banner`}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No banner uploaded
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Event logo
                </p>
                {event.logoUrl ? (
                  <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted/40 p-4">
                    <div className="relative size-32 overflow-hidden rounded-md border bg-background">
                      <Image
                        src={event.logoUrl}
                        alt={`${event.name} logo`}
                        fill
                        sizes="128px"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No logo uploaded
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Gallery images ({event.galleryImages?.length ?? 0})
              </p>
              {event.galleryImages?.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                  {event.galleryImages.map((url, index) => (
                    <div
                      key={`${url}-${index}`}
                      className="relative aspect-video overflow-hidden rounded-md border bg-muted"
                    >
                      <Image
                        src={url}
                        alt={`${event.name} gallery ${index + 1}`}
                        fill
                        sizes="200px"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No gallery images uploaded
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b pb-3">
            <CardTitle>3. Tickets ({landingData.tickets.length})</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href={routes.dashboard.events.section(eventId, "tickets")}>
                <Pencil aria-hidden="true" />
                Edit
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-4">
            {landingData.tickets.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {landingData.tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-start justify-between gap-3 rounded-md border p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{ticket.name}</p>
                      {ticket.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {ticket.description}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {ticket.remaining} available
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No active ticket categories configured.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b pb-3">
            <CardTitle>
              4. Registration form ({landingData.fields.length} fields)
            </CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href={routes.dashboard.events.section(eventId, "form")}>
                <Pencil aria-hidden="true" />
                Edit
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-4">
            {landingData.fields.length ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {landingData.fields.map((field) => (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {field.label}
                      </p>
                      <p className="text-xs text-muted-foreground uppercase">
                        {field.type}
                      </p>
                    </div>
                    <Badge
                      variant={field.required ? "default" : "secondary"}
                      className="shrink-0"
                    >
                      {field.required ? "Required" : "Optional"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No registration fields configured.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b pb-3">
            <CardTitle>5. Landing page</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href={routes.dashboard.events.section(eventId, "builder")}>
                <Pencil aria-hidden="true" />
                Edit
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <ReviewField
                label="Template"
                value={landingData.landingPage.template}
              />
              <ReviewField
                label="Font"
                value={landingData.landingPage.theme.font}
              />
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Accent color
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className="size-4 rounded-sm border"
                    style={{
                      backgroundColor: landingData.landingPage.theme.primary,
                    }}
                  />
                  <span>{landingData.landingPage.theme.primary}</span>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Sections ({visibleSectionsCount} visible of{" "}
                {landingData.landingPage.sections.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {landingData.landingPage.sections.map((section) => (
                  <Badge
                    key={section.id}
                    variant={section.visible ? "outline" : "secondary"}
                  >
                    {section.data.title || landingSectionLabels[section.type]}
                    {!section.visible && " (Hidden)"}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </EventSetupFlow>
  );
}
