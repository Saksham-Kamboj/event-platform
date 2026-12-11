import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { EventReviewControls } from "@/components/forms/event-review-controls";
import { EventSetupFlow } from "@/components/forms/event-setup-flow";
import { LandingPagePreview } from "@/components/landing/landing-page-preview";
import { getMapEmbedUrl } from "@/components/landing/landing-section-content";
import { PreviewableImage } from "@/components/shared/image-lightbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/lib/routes";
import { formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { landingSectionLabels } from "@/lib/validations/landing-page";
import { getOwnedEvent } from "@/server/queries/events";
import { getOwnedLandingPage } from "@/server/queries/landing-pages";
import { getOwnedEventPublishReadiness } from "@/server/services/event-publish-readiness";
import { isEventReviewCurrent } from "@/server/services/event-review";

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
  const readiness = await getOwnedEventPublishReadiness(
    eventId,
    event.organizationId.toString(),
  );
  if (!readiness) notFound();

  const reviewSections = landingData.landingPage.sections.filter(
    (section) => section.type !== "schedule",
  );
  const visibleSectionsCount = reviewSections.filter(
    (section) => section.visible,
  ).length;

  return (
    <EventSetupFlow eventId={eventId} currentStep="review" hideFooter>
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

        <EventReviewControls
          eventId={eventId}
          isCurrent={isEventReviewCurrent(readiness.event)}
          reviewedAt={
            readiness.event.reviewedAt
              ? formatDateTime(readiness.event.reviewedAt)
              : ""
          }
          canMarkComplete={
            readiness.ready && readiness.event.status !== "CANCELLED"
          }
          issue={readiness.missing[0]}
        >
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3 border-b pb-3">
              <CardTitle>1. Event details</CardTitle>
              <Button asChild variant="outline" size="sm">
                <Link
                  href={routes.dashboard.events.section(eventId, "details")}
                >
                  <Pencil aria-hidden="true" />
                  Edit
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <ReviewField label="Event name" value={event.name} />
                <ReviewField label="Category" value={event.category} />
                <ReviewField label="Date" value={formatDate(event.date)} />
                <ReviewField
                  label="Time"
                  value={`${formatTime(event.startTime)} – ${formatTime(event.endTime)} IST`}
                />
                <ReviewField
                  label="Event mode"
                  value={event.mode === "ONLINE" ? "Online" : "In person"}
                />
                {(event.mode === "ONLINE" || event.meetingLink) && (
                  <ReviewField
                    label="Online meeting link"
                    value={event.meetingLink ?? "Not set"}
                  />
                )}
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
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ReviewField
                  label="Registration opens"
                  value={
                    event.registrationStart
                      ? formatDateTime(event.registrationStart)
                      : "Open immediately"
                  }
                />
                <ReviewField
                  label="Registration closes"
                  value={
                    event.registrationEnd
                      ? formatDateTime(event.registrationEnd)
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
                      <PreviewableImage
                        src={event.bannerUrl}
                        alt={`${event.name} banner`}
                        sizes="(min-width: 768px) 50vw, 100vw"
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
                        <PreviewableImage
                          src={event.logoUrl}
                          alt={`${event.name} logo`}
                          sizes="128px"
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
                    {event.galleryImages.map((url: string, index: number) => (
                      <div
                        key={`${url}-${index}`}
                        className="relative aspect-video overflow-hidden rounded-md border bg-muted"
                      >
                        <PreviewableImage
                          src={url}
                          alt={`${event.name} gallery ${index + 1}`}
                          sizes="200px"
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
                <Link
                  href={routes.dashboard.events.section(eventId, "tickets")}
                >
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
                <Link
                  href={routes.dashboard.events.section(eventId, "builder")}
                >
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
                      className="size-4 rounded-md border"
                      style={{
                        backgroundColor: landingData.landingPage.theme.primary,
                      }}
                    />
                    <span>{landingData.landingPage.theme.primary}</span>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Sections ({visibleSectionsCount} visible of{" "}
                  {reviewSections.length})
                </p>
                <div className="space-y-3">
                  {reviewSections.map((section) => (
                    <div
                      key={section.id}
                      className="space-y-3 rounded-md border p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">
                            {section.data.title ||
                              landingSectionLabels[section.type]}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {landingSectionLabels[section.type]}
                          </p>
                        </div>
                        <Badge
                          variant={section.visible ? "outline" : "secondary"}
                        >
                          {section.visible ? "Visible" : "Hidden"}
                        </Badge>
                      </div>

                      {section.type === "contact" && (
                        <div className="space-y-3">
                          <div className="grid gap-3 sm:grid-cols-3">
                            <ReviewField
                              label="Organizer name"
                              value={section.data.organizerName ?? ""}
                            />
                            <ReviewField
                              label="Contact email"
                              value={section.data.email ?? ""}
                            />
                            <ReviewField
                              label="Contact phone"
                              value={section.data.phone ?? ""}
                            />
                          </div>
                          {section.data.content && (
                            <ReviewField
                              label="Message"
                              value={section.data.content}
                            />
                          )}
                        </div>
                      )}

                      {(section.type === "about" ||
                        section.type === "venue") && (
                        <div className="space-y-3">
                          <ReviewField
                            label="Description"
                            value={section.data.content}
                          />
                          {section.type === "venue" && section.data.linkUrl && (
                            <div className="space-y-1">
                              <p className="text-xs font-medium text-muted-foreground">
                                Map or directions URL
                              </p>
                              <Link
                                href={section.data.linkUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block text-sm break-all text-primary hover:underline"
                              >
                                {section.data.linkUrl}
                              </Link>
                            </div>
                          )}
                          {(section.data.imageUrl ||
                            (section.type === "venue" &&
                              section.data.linkUrl)) && (
                            <div
                              className={
                                section.data.imageUrl &&
                                section.type === "venue" &&
                                section.data.linkUrl
                                  ? "grid gap-4 md:grid-cols-2"
                                  : undefined
                              }
                            >
                              {section.data.imageUrl && (
                                <div className="space-y-1">
                                  <p className="text-xs font-medium text-muted-foreground">
                                    Section image
                                  </p>
                                  <div className="relative aspect-video w-full overflow-hidden rounded-md border bg-muted">
                                    <PreviewableImage
                                      src={section.data.imageUrl}
                                      alt={
                                        section.data.title ||
                                        landingSectionLabels[section.type]
                                      }
                                      sizes="(min-width: 768px) 50vw, 100vw"
                                    />
                                  </div>
                                </div>
                              )}
                              {section.type === "venue" &&
                                section.data.linkUrl && (
                                  <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground">
                                      Map preview
                                    </p>
                                    <div className="aspect-video w-full overflow-hidden rounded-md border bg-muted">
                                      <iframe
                                        title={
                                          section.data.title
                                            ? `${section.data.title} map`
                                            : "Venue map"
                                        }
                                        src={getMapEmbedUrl(
                                          section.data.linkUrl,
                                          section.data.content,
                                        )}
                                        className="h-full w-full border-0"
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        allowFullScreen
                                      />
                                    </div>
                                  </div>
                                )}
                            </div>
                          )}
                        </div>
                      )}

                      {(section.type === "speakers" ||
                        section.type === "sponsors" ||
                        section.type === "faq") &&
                        (section.data.items.length > 0 ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {section.data.items.map((item, index) => (
                              <div
                                key={`${item.title}-${index}`}
                                className="flex items-start gap-3 rounded-md border p-3"
                              >
                                {item.imageUrl && (
                                  <div className="relative size-12 shrink-0 overflow-hidden rounded-md border bg-muted">
                                    <PreviewableImage
                                      src={item.imageUrl}
                                      alt={item.title}
                                      sizes="48px"
                                    />
                                  </div>
                                )}
                                <div className="min-w-0 space-y-0.5">
                                  <p className="text-sm font-medium">
                                    {item.title}
                                  </p>
                                  {item.description && (
                                    <p className="line-clamp-2 text-xs text-muted-foreground">
                                      {item.description}
                                    </p>
                                  )}
                                  {item.linkUrl && (
                                    <p className="truncate text-xs text-primary">
                                      {item.linkUrl}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            No items added yet.
                          </p>
                        ))}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </EventReviewControls>
      </div>
    </EventSetupFlow>
  );
}
