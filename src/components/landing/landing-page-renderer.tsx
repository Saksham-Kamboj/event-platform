import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Command,
  ExternalLink,
  MapPin,
  Users,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { LandingSectionContent } from "@/components/landing/landing-section-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/lib/routes";
import { formatDate, formatTime } from "@/lib/utils";
import type {
  LandingEventData,
  LandingFont,
  LandingPageData,
} from "@/lib/validations/landing-page";

const fontFamilies: Record<LandingFont, string> = {
  Geist: "var(--font-sans), Arial, sans-serif",
  Inter: "Inter, var(--font-sans), sans-serif",
  Serif: 'Georgia, "Times New Roman", serif',
  Monospace: "ui-monospace, SFMono-Regular, Menlo, monospace",
};

type Props = {
  event: LandingEventData;
  landingPage: LandingPageData;
  registrationPanel?: ReactNode;
  onRegisterClick?: () => void;
  preview?: boolean;
  backHref?: string;
  backLabel?: string;
};

/** Selects readable foreground contrast for the supplied background color. */
function getContrastColor(hex: string) {
  const red = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const green = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.45 ? "#172033" : "#ffffff";
}

/** Renders the landing page renderer component. */
export function LandingPageRenderer({
  event,
  landingPage,
  registrationPanel,
  onRegisterClick,
  preview = false,
  backHref,
  backLabel = "Back to events",
}: Readonly<Props>) {
  const { theme } = landingPage;
  const style: CSSProperties & {
    "--landing-primary": string;
    "--landing-primary-foreground": string;
  } = {
    "--landing-primary": theme.primary,
    "--landing-primary-foreground": getContrastColor(theme.primary),
    fontFamily: fontFamilies[theme.font],
  };
  const heroImage = event.bannerUrl || landingPage.heroImageUrl;
  const venueLocation =
    landingPage.sections
      .find((section) => section.type === "venue")
      ?.data.content.trim() || event.venue;

  return (
    <main className="min-h-screen bg-background text-foreground" style={style}>
      {backHref && (
        <header className="border-b border-border bg-card px-4 py-3">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <Button asChild variant="outline" size="sm">
              <Link href={backHref}>
                <ArrowLeft aria-hidden="true" />
                {backLabel}
              </Link>
            </Button>
          </div>
        </header>
      )}
      {landingPage.template === "classic" ? (
        <section
          className={`relative isolate overflow-hidden bg-(--landing-primary) px-4 text-white ${preview ? "py-6 md:py-8" : "py-8 md:py-8"}`}
        >
          {heroImage && (
            <>
              <Image
                src={heroImage}
                alt=""
                fill
                sizes="100vw"
                preload
                loading="eager"
                unoptimized
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-slate-950/70"
              />
            </>
          )}
          <HeroDetails
            event={event}
            landingPage={landingPage}
            onRegisterClick={onRegisterClick}
            preview={preview}
          />
        </section>
      ) : (
        <section
          className={`bg-card px-4 ${preview ? "py-6" : "py-8 md:py-8"}`}
        >
          <div
            className={`mx-auto grid max-w-6xl items-center ${preview ? "gap-4" : "gap-4 md:grid-cols-2"}`}
          >
            <HeroDetails
              event={event}
              landingPage={landingPage}
              editorial
              onRegisterClick={onRegisterClick}
              preview={preview}
            />
            <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
              {heroImage ? (
                <Image
                  src={heroImage}
                  alt={`${event.name} cover`}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  preload
                  loading="eager"
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-(--landing-primary)/15" />
              )}
            </div>
          </div>
        </section>
      )}
      <div
        className={`mx-auto grid max-w-6xl px-4 ${preview ? "gap-4 py-6" : "gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8"}`}
      >
        <div className="space-y-8">
          <Card
            aria-labelledby="landing-event-timing-title"
            className="[--card-spacing:--spacing(5)]"
          >
            <CardHeader className="border-b">
              <CardTitle id="landing-event-timing-title" className="text-base">
                Event date &amp; timing
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <CalendarDays
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-(--landing-primary)"
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Date
                  </p>
                  <p className="text-sm font-medium">
                    {formatDate(event.date)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-(--landing-primary)"
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Time
                  </p>
                  <p className="text-sm font-medium">
                    {formatTime(event.startTime)} – {formatTime(event.endTime)}{" "}
                    IST
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-(--landing-primary)"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {event.mode === "ONLINE" ? "Format" : "Location"}
                  </p>
                  <p className="text-sm font-medium wrap-break-word">
                    {event.mode === "ONLINE"
                      ? "Online event"
                      : venueLocation || "Venue to be announced"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          {landingPage.sections
            .filter(
              (section) => section.visible && section.type !== "schedule",
            )
            .map((section) => (
              <LandingSectionContent key={section.id} section={section} />
            ))}
          {event.galleryImages.length > 0 && (
            <section aria-labelledby="landing-gallery-title">
              <h2
                id="landing-gallery-title"
                className="text-2xl font-bold tracking-tight"
              >
                Event gallery
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {event.galleryImages.map((url, index) => (
                  <div
                    key={`${url}-${index}`}
                    className="relative aspect-video overflow-hidden rounded-md border border-border"
                  >
                    <Image
                      src={url}
                      alt={`${event.name} gallery image ${index + 1}`}
                      fill
                      sizes="(min-width: 640px) 33vw, 50vw"
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        {registrationPanel}
      </div>
      <footer
        className={`border-t border-border px-4 text-center text-xs text-muted-foreground ${preview ? "py-4" : "py-6"}`}
      >
        Powered by Gatherly
      </footer>
    </main>
  );
}

/** Renders the hero details component. */
function HeroDetails({
  event,
  landingPage,
  editorial = false,
  onRegisterClick,
  preview = false,
}: Readonly<{
  event: LandingEventData;
  landingPage: LandingPageData;
  editorial?: boolean;
  onRegisterClick?: () => void;
  preview?: boolean;
}>) {
  const titleSize = preview ? "text-3xl md:text-4xl" : "text-4xl md:text-6xl";
  const titleSpacing = "mt-4";
  const descriptionSpacing = "mt-4";
  const detailsSpacing = "mt-4";
  const actionsSpacing = "mt-4";
  return (
    <div
      className={`relative mx-auto w-full max-w-6xl ${editorial ? "" : "text-white"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {event.logoUrl && (
            <Image
              src={event.logoUrl}
              alt={`${event.name} logo`}
              width={44}
              height={44}
              unoptimized
              className={`size-11 shrink-0 rounded-md border object-cover shadow-sm ${editorial ? "border-border" : "border-white/20"}`}
            />
          )}
          <span
            className={`rounded-md px-3 py-1 text-xs font-semibold ${editorial ? "bg-(--landing-primary)/10 text-(--landing-primary)" : "bg-white/15"}`}
          >
            {event.category}
          </span>
        </div>
        <Link
          href={routes.home}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-semibold ${editorial ? "border border-border bg-background text-foreground hover:text-primary" : "bg-white/15 text-white hover:bg-white/25"}`}
        >
          <Command aria-hidden="true" className="size-4" />
          <span>Gatherly.</span>
        </Link>
      </div>
      <h1
        className={`${titleSpacing} max-w-3xl font-bold leading-tight ${titleSize}`}
      >
        {landingPage.headline || event.name}
      </h1>
      <p
        className={`${descriptionSpacing} line-clamp-2 max-w-2xl text-lg leading-8 ${editorial ? "text-muted-foreground" : "text-white/85"}`}
      >
        {landingPage.subheading || event.description}
      </p>
      <div
        className={`${detailsSpacing} flex flex-wrap gap-4 text-sm ${editorial ? "text-muted-foreground" : "text-white/85"}`}
      >
        <span className="flex items-center gap-2">
          <CalendarDays aria-hidden="true" size={17} />
          {formatDate(event.date)} · {formatTime(event.startTime)}
        </span>
        <span className="flex items-center gap-2">
          <MapPin aria-hidden="true" size={17} />
          {event.mode === "ONLINE"
            ? "Online event"
            : landingPage.sections
                .find((section) => section.type === "venue")
                ?.data.content.trim() ||
              event.venue ||
              "Venue to be announced"}
        </span>
        {event.remainingSeats !== null &&
          event.remainingSeats !== undefined && (
            <span className="flex items-center gap-2">
              <Users aria-hidden="true" size={17} />
              {event.remainingSeats} seats remaining
            </span>
          )}
      </div>
      <div className={`${actionsSpacing} flex flex-wrap gap-3`}>
        {onRegisterClick ? (
          <button
            type="button"
            onClick={onRegisterClick}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-(--landing-primary) px-4 py-2 text-sm font-semibold text-(--landing-primary-foreground) hover:opacity-90"
          >
            Register for free
          </button>
        ) : (
          <Link
            href="#register"
            className="inline-flex items-center gap-2 rounded-md bg-(--landing-primary) px-4 py-2 text-sm font-semibold text-(--landing-primary-foreground) hover:opacity-90"
          >
            Register for free
          </Link>
        )}
        {event.mode === "ONLINE" && event.meetingLink && (
          <Link
            href={event.meetingLink}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold ${editorial ? "border border-border bg-card" : "bg-white/15 text-white hover:bg-white/25"}`}
          >
            Open meeting link
            <ExternalLink aria-hidden="true" size={15} />
          </Link>
        )}
        {event.promotionalVideoUrl && (
          <Link
            href={event.promotionalVideoUrl}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold ${editorial ? "border border-border bg-card" : "bg-white/15 text-white hover:bg-white/25"}`}
          >
            Watch promotional video
            <ExternalLink aria-hidden="true" size={15} />
          </Link>
        )}
      </div>
    </div>
  );
}
