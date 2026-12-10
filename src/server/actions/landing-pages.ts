"use server";

import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { eventIdSchema } from "@/lib/validations/event";
import { landingPageSchema } from "@/lib/validations/landing-page";
import { EventModel } from "@/models/event";
import { LandingPageModel } from "@/models/landing-page";
import { getOrganizationAccess } from "@/server/authz";
import {
  beginEventSetupChange,
  finishEventSetupChange,
} from "@/server/services/event-review";
import { revalidatePath } from "next/cache";

/** Validates and saves the landing page data. */
export async function saveLandingPage(eventId: unknown, input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const organizationId = access.organizationId;

  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  const parsedPage = landingPageSchema.safeParse(input);
  if (!parsedPage.success) {
    return {
      ok: false as const,
      error: parsedPage.error.issues[0]?.message ?? "Invalid landing page",
    };
  }

  await connectDB();
  const event = await EventModel.findOne({
    _id: parsedEventId.data,
    organizationId,
  })
    .select("slug")
    .lean();

  if (!event) return { ok: false as const, error: "Event not found" };

  const { heroImageUrl, ...pageData } = parsedPage.data;
  const venueContent = parsedPage.data.sections
    .find((section) => section.type === "venue")
    ?.data.content.trim();
  const contactSection = parsedPage.data.sections.find(
    (section) => section.type === "contact",
  );
  const contactOrganizer = contactSection?.data.organizerName?.trim();
  const contactEmail = contactSection?.data.email?.trim();
  const contactPhone = contactSection?.data.phone?.trim();

  const eventSet: Record<string, string> = {};
  const eventUnset: Record<string, 1> = {};
  if (venueContent) eventSet.venue = venueContent;
  else eventUnset.venue = 1;
  if (contactOrganizer) eventSet.organizerName = contactOrganizer;
  else if (contactSection) eventUnset.organizerName = 1;
  if (contactEmail) eventSet.contactEmail = contactEmail;
  else if (contactSection) eventUnset.contactEmail = 1;
  if (contactPhone) eventSet.contactPhone = contactPhone;
  else if (contactSection) eventUnset.contactPhone = 1;

  if (!(await beginEventSetupChange(parsedEventId.data, organizationId))) {
    return { ok: false as const, error: "Event not found" };
  }

  try {
    await Promise.all([
      LandingPageModel.findOneAndUpdate(
        { eventId: parsedEventId.data },
        {
          $set: {
            ...pageData,
            ...(heroImageUrl ? { heroImageUrl } : {}),
          },
          ...(!heroImageUrl ? { $unset: { heroImageUrl: 1 } } : {}),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      ),
      EventModel.updateOne(
        { _id: parsedEventId.data, organizationId },
        {
          ...(Object.keys(eventSet).length ? { $set: eventSet } : {}),
          ...(Object.keys(eventUnset).length ? { $unset: eventUnset } : {}),
        },
      ),
    ]);
  } finally {
    await finishEventSetupChange(parsedEventId.data, organizationId);
  }

  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "builder"),
  );
  revalidatePath(routes.dashboard.events.section(parsedEventId.data, "review"));
  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "settings"),
  );
  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "overview"),
  );
  revalidatePath(routes.public.event(event.slug));
  return { ok: true as const, data: { id: parsedEventId.data } };
}
