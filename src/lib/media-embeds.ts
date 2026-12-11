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

/** Converts a YouTube/Vimeo watch URL into an embeddable iframe URL. */
export function getVideoEmbedUrl(videoUrl: string) {
  try {
    const parsed = new URL(videoUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./u, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").find(Boolean);
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      if (parsed.pathname.startsWith("/embed/")) {
        return `https://www.youtube.com${parsed.pathname}`;
      }
      const pathId = /\/(?:shorts|live)\/([^/?#]+)/u.exec(parsed.pathname)?.[1];
      const id = parsed.searchParams.get("v") ?? pathId;
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = parsed.pathname.split("/").findLast(Boolean);
      if (id && /^\d+$/u.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
  } catch {
    return null;
  }

  return null;
}
