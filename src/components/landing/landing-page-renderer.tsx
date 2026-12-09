import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ExternalLink, MapPin, Users } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { LandingSectionContent } from "@/components/landing/landing-section-content";
import { formatDate } from "@/lib/utils";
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
};

function getContrastColor(hex: string) {
  const red = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const green = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.45 ? "#172033" : "#ffffff";
}

export function LandingPageRenderer({
  event,
  landingPage,
  registrationPanel,
}: Props) {
  const { theme } = landingPage;
  const style: CSSProperties & {
    "--landing-primary": string;
    "--landing-primary-foreground": string;
  } = {
    "--landing-primary": theme.primary,
    "--landing-primary-foreground": getContrastColor(theme.primary),
    fontFamily: fontFamilies[theme.font],
  };
  const heroImage = landingPage.heroImageUrl || event.bannerUrl;

  return (
    <main className="min-h-screen bg-background text-foreground" style={style}>
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center gap-3 font-semibold">
          {event.logoUrl && (
            <Image
              src={event.logoUrl}
              alt={`${event.name} logo`}
              width={40}
              height={40}
              unoptimized
              className="size-10 rounded-md object-cover"
            />
          )}
          <span>{event.name}</span>
        </div>
      </header>
      {landingPage.template === "classic" ? (
        <section className="relative isolate overflow-hidden bg-[var(--landing-primary)] px-6 py-16 text-white md:py-24">
          {heroImage && (
            <>
              <Image
                src={heroImage}
                alt=""
                fill
                priority
                unoptimized
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-slate-950/70"
              />
            </>
          )}
          <HeroDetails event={event} landingPage={landingPage} />
        </section>
      ) : (
        <section className="bg-card px-6 py-12 md:py-16">
          <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-2">
            <HeroDetails event={event} landingPage={landingPage} editorial />
            <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
              {heroImage ? (
                <Image
                  src={heroImage}
                  alt={`${event.name} cover`}
                  fill
                  priority
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-[var(--landing-primary)]/15" />
              )}
            </div>
          </div>
        </section>
      )}
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-10">
          {landingPage.sections
            .filter((section) => section.visible)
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
                    className="relative aspect-video overflow-hidden rounded-lg border border-border"
                  >
                    <Image
                      src={url}
                      alt={`${event.name} gallery image ${index + 1}`}
                      fill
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
      <footer className="border-t border-border px-6 py-8 text-center text-xs text-muted-foreground">
        Powered by Gatherly
      </footer>
    </main>
  );
}

function HeroDetails({
  event,
  landingPage,
  editorial = false,
}: {
  event: LandingEventData;
  landingPage: LandingPageData;
  editorial?: boolean;
}) {
  return (
    <div
      className={`relative mx-auto w-full max-w-6xl ${editorial ? "" : "text-white"}`}
    >
      <span
        className={`rounded-md px-3 py-1 text-xs font-semibold ${editorial ? "bg-[var(--landing-primary)]/10 text-[var(--landing-primary)]" : "bg-white/15"}`}
      >
        {event.category}
      </span>
      <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
        {landingPage.headline}
      </h1>
      <p
        className={`mt-5 max-w-2xl text-lg leading-8 ${editorial ? "text-muted-foreground" : "text-white/85"}`}
      >
        {landingPage.subheading}
      </p>
      <div
        className={`mt-8 flex flex-wrap gap-5 text-sm ${editorial ? "text-muted-foreground" : "text-white/85"}`}
      >
        <span className="flex items-center gap-2">
          <CalendarDays aria-hidden="true" size={17} />
          {formatDate(event.date)} · {event.startTime}
        </span>
        <span className="flex items-center gap-2">
          <MapPin aria-hidden="true" size={17} />
          {event.mode === "ONLINE" ? "Online event" : event.venue}
        </span>
        {event.remainingSeats !== null &&
          event.remainingSeats !== undefined && (
            <span className="flex items-center gap-2">
              <Users aria-hidden="true" size={17} />
              {event.remainingSeats} seats remaining
            </span>
          )}
      </div>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link
          href="#register"
          className="inline-flex items-center gap-2 rounded-md bg-[var(--landing-primary)] px-4 py-2 text-sm font-semibold text-[var(--landing-primary-foreground)] hover:opacity-90"
        >
          Register for free
        </Link>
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
