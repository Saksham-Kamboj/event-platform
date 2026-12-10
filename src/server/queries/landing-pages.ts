import { connectDB } from "@/lib/db";
import { createDefaultLandingPage } from "@/lib/landing-page-defaults";
import { landingPageSchema } from "@/lib/validations/landing-page";
import { EventModel } from "@/models/event";
import { LandingPageModel } from "@/models/landing-page";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getOwnedEvent } from "@/server/queries/events";
import { getRegistrationFields } from "@/server/queries/registration-forms";
import { publicEventStatuses } from "@/lib/event-status";

/** Returns the landing page data value or record to its caller. */
function getLandingPageData(
  landing: Record<string, unknown> | null,
  event: {
    name: string;
    description: string;
    venue?: string;
    bannerUrl?: string;
  },
) {
  if (
    !landing ||
    !Array.isArray(landing.sections) ||
    !landing.sections.length
  ) {
    return createDefaultLandingPage(event);
  }

  return landingPageSchema.parse({
    ...landing,
    headline: landing.headline ?? event.name,
    subheading: landing.subheading ?? event.description,
    heroImageUrl: landing.heroImageUrl ?? event.bannerUrl,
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
    landingPage: getLandingPageData(landing, event),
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

/** Returns the public landing page value or record to its caller. */
export async function getPublicLandingPage(slug: string) {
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

  const [landing, tickets, fields] = await Promise.all([
    LandingPageModel.findOne({ eventId: event._id }).lean(),
    TicketCategoryModel.find({
      eventId: event._id,
      isActive: { $ne: false },
    })
      .sort({ order: 1 })
      .lean(),
    getRegistrationFields(String(event._id)),
  ]);
  const registrationCount = event.registrationCount ?? 0;
  const remainingSeats =
    event.maxRegistrations !== undefined && event.maxRegistrations !== null
      ? Math.max(0, event.maxRegistrations - registrationCount)
      : null;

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
      remainingSeats,
      registrationCount,
    },
    landingPage: getLandingPageData(landing, event),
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
    fields,
  };
}
