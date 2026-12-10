import Image from "next/image";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import {
  landingSectionLabels,
  type LandingSection,
} from "@/lib/validations/landing-page";

type Props = {
  section: LandingSection;
};

/** Renders the section image component. */
function SectionImage({ src, alt }: Readonly<{ src: string; alt: string }>) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
      <Image src={src} alt={alt} fill unoptimized className="object-cover" />
    </div>
  );
}

/** Renders the item list component. */
function ItemList({ section }: Readonly<Props>) {
  const { type, data } = section;
  if (!data.items.length) {
    return (
      <p className="text-sm text-muted-foreground">
        {type === "faq"
          ? "Questions and answers will appear here."
          : "Details will be announced soon."}
      </p>
    );
  }

  if (type === "faq") {
    return (
      <div className="space-y-3">
        {data.items.map((item, index) => (
          <Card key={`${item.title}-${index}`}>
            <details className="group p-4">
              <summary className="cursor-pointer font-semibold">
                {item.title}
              </summary>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {item.description}
              </p>
            </details>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {data.items.map((item, index) => (
        <Card key={`${item.title}-${index}`}>
          <CardContent className="space-y-3 p-4">
            {item.imageUrl && (
              <SectionImage src={item.imageUrl} alt={item.title} />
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
      <div className="mt-4 space-y-4">
        {(type === "about" || type === "venue") && data.imageUrl && (
          <SectionImage
            src={data.imageUrl}
            alt={data.title || eventTitle(type)}
          />
        )}
        {type === "about" && (
          <p className="whitespace-pre-line text-base leading-8 text-muted-foreground">
            {data.content}
          </p>
        )}
        {type === "schedule" && <ItemList section={section} />}
        {type === "speakers" && <ItemList section={section} />}
        {type === "sponsors" && <ItemList section={section} />}
        {type === "faq" && <ItemList section={section} />}
        {type === "venue" && (
          <>
            <p className="whitespace-pre-line text-base leading-8 text-muted-foreground">
              {data.content}
            </p>
            {data.linkUrl && (
              <Link
                href={data.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex text-sm font-semibold text-(--landing-primary) hover:underline"
              >
                View map and directions
              </Link>
            )}
          </>
        )}
        {type === "contact" && (
          <>
            {data.content && (
              <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                {data.content}
              </p>
            )}
            <div className="flex flex-wrap gap-4 text-sm">
              {data.email && (
                <Link
                  href={`mailto:${data.email}`}
                  className="font-semibold text-(--landing-primary) hover:underline"
                >
                  {data.email}
                </Link>
              )}
              {data.phone && (
                <Link
                  href={`tel:${data.phone}`}
                  className="font-semibold text-(--landing-primary) hover:underline"
                >
                  {data.phone}
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Returns the event-specific heading associated with a landing section type. */
function eventTitle(type: LandingSection["type"]) {
  return `${landingSectionLabels[type]} image`;
}
