import Link from "next/link";
import { PreviewableImage } from "@/components/shared/image-lightbox";
import { Card, CardContent } from "@/components/ui/card";
import {
  landingSectionLabels,
  type LandingSection,
} from "@/lib/validations/landing-page";

type Props = {
  section: LandingSection;
};

/** Converts a venue map link into an embeddable iframe URL when possible. */
export function getMapEmbedUrl(linkUrl: string, fallbackQuery?: string) {
  try {
    const parsed = new URL(linkUrl);
    const host = parsed.hostname.toLowerCase();
    const isGoogleMaps =
      host === "maps.google.com" ||
      (host.endsWith("google.com") && parsed.pathname.startsWith("/maps"));

    if (isGoogleMaps) {
      if (
        parsed.pathname.startsWith("/maps/embed") ||
        parsed.searchParams.get("output") === "embed"
      ) {
        return linkUrl;
      }

      const placeMatch = /\/maps\/place\/([^/]+)/.exec(parsed.pathname);
      const query =
        parsed.searchParams.get("q") ??
        parsed.searchParams.get("query") ??
        (placeMatch?.[1]
          ? decodeURIComponent(placeMatch[1].replaceAll("+", " "))
          : undefined) ??
        fallbackQuery;

      if (query) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
      }
    }

    if ((host === "maps.app.goo.gl" || host === "goo.gl") && fallbackQuery) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`;
    }
  } catch {
    if (fallbackQuery) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`;
    }
  }

  return linkUrl;
}

/** Converts a YouTube (or similar) watch URL into an embeddable iframe URL. */
export function getVideoEmbedUrl(videoUrl: string) {
  try {
    const parsed = new URL(videoUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./u, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) return videoUrl;
      const id =
        parsed.searchParams.get("v") ??
        parsed.pathname.match(/\/(?:shorts|live)\/([^/?#]+)/u)?.[1];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }

    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/u.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }

  return null;
}

/** Renders the section image component. */
function SectionImage({
  src,
  alt,
  className = "w-full",
  sizes = "(min-width: 1024px) 672px, 100vw",
}: Readonly<{
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
}>) {
  return (
    <div
      className={`relative aspect-video overflow-hidden rounded-md bg-muted ${className}`}
    >
      <PreviewableImage src={src} alt={alt} sizes={sizes} />
    </div>
  );
}

/** Renders the item list component. */
function ItemList({ section }: Readonly<Props>) {
  const { type, data } = section;
  const validItems = data.items.filter(
    (item) =>
      item.title.trim() ||
      item.description.trim() ||
      item.imageUrl ||
      item.linkUrl,
  );
  if (!validItems.length) {
    const emptyMessages: Partial<Record<LandingSection["type"], string>> = {
      speakers: "Speaker and guest details will appear here.",
      sponsors: "Sponsor details will appear here.",
      faq: "Questions and answers will appear here.",
    };
    return (
      <p className="text-sm text-muted-foreground">
        {emptyMessages[type] ?? "Details will be announced soon."}
      </p>
    );
  }

  if (type === "faq") {
    return (
      <div className="space-y-2">
        {validItems.map((item, index) => (
          <Card key={`${item.title}-${index}`} className="py-0">
            <details className="group p-3">
              <summary className="cursor-pointer font-semibold">
                {item.title}
              </summary>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {item.description}
              </p>
            </details>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {validItems.map((item, index) => (
        <Card key={`${item.title}-${index}`} className="p-3">
          <CardContent className="space-y-2 p-0">
            {item.imageUrl && (
              <SectionImage
                src={item.imageUrl}
                alt={item.title}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              />
            )}
            <div>
              <h3 className="font-semibold">{item.title}</h3>
              {item.description && (
                <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
            {item.linkUrl && (
              <Link
                href={item.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-(--landing-primary) hover:underline"
              >
                {type === "sponsors" ? "Visit sponsor" : "Learn more"}
              </Link>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Renders the landing section content component. */
export function LandingSectionContent({ section }: Readonly<Props>) {
  const { data, type } = section;

  return (
    <section aria-labelledby={`landing-section-${section.id}`}>
      <h2
        id={`landing-section-${section.id}`}
        className="text-2xl font-bold tracking-tight"
      >
        {data.title || landingSectionLabels[type]}
      </h2>
      <div className="mt-3 space-y-3">
        {type === "about" &&
          (data.imageUrl || data.content.trim() ? (
            <div
              className={
                data.imageUrl
                  ? "grid items-start gap-4 md:grid-cols-2"
                  : undefined
              }
            >
              {data.imageUrl && (
                <SectionImage
                  src={data.imageUrl}
                  alt={data.title || eventTitle(type)}
                  sizes="(min-width: 768px) 50vw, 100vw"
                />
              )}
              {data.content.trim() && (
                <p className="whitespace-pre-line text-base leading-8 text-muted-foreground">
                  {data.content}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Event overview details will appear here.
            </p>
          ))}
        {type === "schedule" && <ItemList section={section} />}
        {type === "speakers" && <ItemList section={section} />}
        {type === "sponsors" && <ItemList section={section} />}
        {type === "faq" && <ItemList section={section} />}
        {type === "venue" &&
          (data.content.trim() || data.imageUrl || data.linkUrl ? (
            <>
              {data.content.trim() && (
                <p className="whitespace-pre-line text-base leading-8 text-muted-foreground">
                  {data.content}
                </p>
              )}
              {(data.imageUrl || data.linkUrl) && (
                <div
                  className={
                    data.imageUrl && data.linkUrl
                      ? "grid gap-4 md:grid-cols-2"
                      : undefined
                  }
                >
                  {data.imageUrl && (
                    <SectionImage
                      src={data.imageUrl}
                      alt={data.title || eventTitle(type)}
                      sizes="(min-width: 768px) 50vw, 100vw"
                    />
                  )}
                  {data.linkUrl && (
                    <div className="space-y-2">
                      <div className="aspect-video overflow-hidden rounded-md border border-border bg-muted">
                        <iframe
                          title={data.title ? `${data.title} map` : "Venue map"}
                          src={getMapEmbedUrl(data.linkUrl, data.content)}
                          className="h-full w-full border-0"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          allowFullScreen
                        />
                      </div>
                      <Link
                        href={data.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex text-sm font-semibold text-(--landing-primary) hover:underline"
                      >
                        Open in Maps
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Venue address, image, and map details will appear here.
            </p>
          ))}
        {type === "contact" &&
          (data.organizerName?.trim() ||
          data.content.trim() ||
          data.email?.trim() ||
          data.phone?.trim() ? (
            <>
              {data.organizerName?.trim() && (
                <p className="text-sm font-medium">{data.organizerName}</p>
              )}
              {data.content.trim() && (
                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                  {data.content}
                </p>
              )}
              {(data.email?.trim() || data.phone?.trim()) && (
                <div className="flex flex-wrap gap-4 text-sm">
                  {data.email?.trim() && (
                    <Link
                      href={`mailto:${data.email}`}
                      className="font-semibold text-(--landing-primary) hover:underline"
                    >
                      {data.email}
                    </Link>
                  )}
                  {data.phone?.trim() && (
                    <Link
                      href={`tel:${data.phone}`}
                      className="font-semibold text-(--landing-primary) hover:underline"
                    >
                      {data.phone}
                    </Link>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Organizer and contact details will appear here.
            </p>
          ))}
      </div>
    </section>
  );
}

/** Returns the event-specific heading associated with a landing section type. */
function eventTitle(type: LandingSection["type"]) {
  return `${landingSectionLabels[type]} image`;
}
