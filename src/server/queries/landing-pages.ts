import { cacheLife, cacheTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { getCacheLifeConfig } from "@/lib/env";
import {
  createDefaultLandingPage,
  type LandingContactDefaults,
} from "@/lib/landing-page-defaults";
import {
  landingPageSchema,
  landingSectionLabels,
  landingSectionTypes,
} from "@/lib/validations/landing-page";
import { EventModel } from "@/models/event";
import { LandingPageModel } from "@/models/landing-page";
import { OrganizationModel } from "@/models/organization";
import { TicketCategoryModel } from "@/models/ticket-category";
import { cacheTags } from "@/server/cache-tags";
import { getOwnedEvent } from "@/server/queries/events";
import { getRegistrationFields } from "@/server/queries/registration-forms";
import { publicEventStatuses } from "@/lib/event-status";

/** Returns the landing page data value or record to its caller. */
function getLandingPageData(
  landing: Record<string, unknown> | null,
  contactDefaults?: LandingContactDefaults,
) {
  if (
    !landing ||
    !Array.isArray(landing.sections) ||
    !landing.sections.length
  ) {
    return createDefaultLandingPage(contactDefaults);
  }

  const normalizedSections = landing.sections.map((section) => {
    if (typeof section !== "object" || section === null) return section;
    const raw = section as {
      type?: unknown;
      data?: Record<string, unknown>;
    };
    const type = landingSectionTypes.find(
      (candidate) => candidate === raw.type,
    );
    const currentTitle =
      typeof raw.data?.title === "string" ? raw.data.title.trim() : "";
    const nextData: Record<string, unknown> = { ...raw.data };
    if (!currentTitle && type) {
      nextData.title = landingSectionLabels[type];
    }
    if (type === "contact" && contactDefaults) {
      const hasValue = (key: string) =>
        typeof nextData[key] === "string" && nextData[key].trim().length > 0;
      if (!hasValue("organizerName") && contactDefaults.organizerName) {
        nextData.organizerName = contactDefaults.organizerName;
      }
      if (!hasValue("email") && contactDefaults.email) {
        nextData.email = contactDefaults.email;
      }
      if (!hasValue("phone") && contactDefaults.phone) {
        nextData.phone = contactDefaults.phone;
      }
    }
    return {
      ...raw,
      data: nextData,
    };
  });

  return landingPageSchema.parse({
    ...landing,
    sections: normalizedSections,
    headline: typeof landing.headline === "string" ? landing.headline : "",
    subheading:
      typeof landing.subheading === "string" ? landing.subheading : "",
  });
}

/** Returns the owned landing page value or record to its caller. */
export async function getOwnedLandingPage(eventId: string) {
  const event = await getOwnedEvent(eventId);
  if (!event) return null;

  const [landing, tickets, fields] = await Promise.all([
    LandingPageModel.findOne({ eventId: event._id }).lean(),
    TicketCategoryModel.find({
      eventId: event._id,
      isActive: { $ne: false },
    })
      .sort({ order: 1 })
      .lean(),
    getRegistrationFields(String(event._id)),
    OrganizationModel.findById(event.organizationId)
      .select("name email phone")
      .lean(),
  ]);
  const registrationCount = event.registrationCount ?? 0;
  const remainingSeats =
    event.maxRegistrations !== undefined && event.maxRegistrations !== null
      ? Math.max(0, event.maxRegistrations - registrationCount)
      : null;

  return {
    eventId: String(event._id),
    event: {
      name: event.name,
      description: event.description,
      category: event.category,
      date: event.date.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      mode: event.mode,
      venue: event.venue ?? "",
      meetingLink: event.meetingLink ?? "",
      bannerUrl: event.bannerUrl ?? "",
      logoUrl: event.logoUrl ?? "",
      galleryImages: event.galleryImages ?? [],
      promotionalVideoUrl: event.promotionalVideoUrl ?? "",
    },
    landingPage: getLandingPageData(landing),
    tickets: tickets.map((ticket) => {
      const categoryRemaining = Math.max(
        0,
        ticket.quantity - (ticket.soldCount ?? 0),
      );
      return {
        id: String(ticket._id),
        name: ticket.name,
        description: ticket.description ?? "",
        remaining:
          remainingSeats === null
            ? categoryRemaining
            : Math.min(categoryRemaining, remainingSeats),
      };
    }),
    fields,
  };
}

/** Caches stable public event, landing page, and registration form metadata by slug. */
async function getCachedPublicLandingContent(slug: string) {
  "use cache";
  cacheLife(getCacheLifeConfig());
  cacheTag(cacheTags.publicEventLanding(slug));

  await connectDB();
  const event = await EventModel.findOne({
    slug,
    status: { $in: [...publicEventStatuses, "CANCELLED"] },
  }).lean();
  if (!event) return null;

  if (event.status === "CANCELLED") {
    return {
      cancelled: true as const,
      event: {
        id: String(event._id),
        name: event.name,
        slug: event.slug,
        date: event.date.toISOString(),
        startTime: event.startTime,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
        status: event.status,
      },
    };
  }

  const [landing, fields] = await Promise.all([
    LandingPageModel.findOne({ eventId: event._id }).lean(),
    getRegistrationFields(String(event._id)),
  ]);

  return {
    cancelled: false as const,
    event: {
      id: String(event._id),
      name: event.name,
      slug: event.slug,
      description: event.description,
      category: event.category,
      date: event.date.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      mode: event.mode,
      venue: event.venue ?? "",
      meetingLink: event.meetingLink ?? "",
      bannerUrl: event.bannerUrl ?? "",
      logoUrl: event.logoUrl ?? "",
      galleryImages: event.galleryImages ?? [],
      promotionalVideoUrl: event.promotionalVideoUrl ?? "",
      status: event.status,
      registrationStart: event.registrationStart?.toISOString() ?? null,
      registrationEnd: event.registrationEnd?.toISOString() ?? null,
    },
    landingPage: getLandingPageData(landing),
    fields,
  };
}

/** Returns the public landing page value or record to its caller, keeping seat counts and registration window live. */
export async function getPublicLandingPage(slug: string) {
  const cached = await getCachedPublicLandingContent(slug);
  if (!cached || cached.cancelled) return cached;

  await connectDB();
  const [liveEvent, tickets] = await Promise.all([
    EventModel.findById(cached.event.id)
      .select(
        "maxRegistrations registrationCount status registrationStart registrationEnd",
      )
      .lean(),
    TicketCategoryModel.find({
      eventId: cached.event.id,
      isActive: { $ne: false },
    })
      .sort({ order: 1 })
      .lean(),
  ]);

  const registrationCount = liveEvent?.registrationCount ?? 0;
  const maxRegistrations = liveEvent?.maxRegistrations;
  const remainingSeats =
    maxRegistrations !== undefined && maxRegistrations !== null
      ? Math.max(0, maxRegistrations - registrationCount)
      : null;

  const registrationStart =
    liveEvent?.registrationStart?.toISOString() ??
    cached.event.registrationStart;
  const registrationEnd =
    liveEvent?.registrationEnd?.toISOString() ?? cached.event.registrationEnd;

  const now = Date.now();
  let registrationWindowState: "not_open" | "closed" | "open" = "open";
  if (registrationStart && new Date(registrationStart).getTime() > now) {
    registrationWindowState = "not_open";
  } else if (registrationEnd && new Date(registrationEnd).getTime() < now) {
    registrationWindowState = "closed";
  }

  return {
    cancelled: false as const,
    event: {
      ...cached.event,
      status: liveEvent?.status ?? cached.event.status,
      remainingSeats,
      registrationCount,
      registrationStart,
      registrationEnd,
      registrationWindowState,
    },
    landingPage: cached.landingPage,
    tickets: tickets
      .map((ticket) => {
        const categoryRemaining = Math.max(
          0,
          ticket.quantity - (ticket.soldCount ?? 0),
        );
        return {
          id: String(ticket._id),
          name: ticket.name,
          description: ticket.description ?? "",
          remaining:
            remainingSeats === null
              ? categoryRemaining
              : Math.min(categoryRemaining, remainingSeats),
        };
      })
      .filter((ticket) => ticket.remaining > 0),
    fields: cached.fields,
  };
}
