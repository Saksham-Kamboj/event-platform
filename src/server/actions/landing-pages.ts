"use server";

import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { eventIdSchema } from "@/lib/validations/event";
import {
  createLandingPageSaveSchema,
  landingPageSchema,
} from "@/lib/validations/landing-page";
import { collectFieldErrors } from "@/lib/validations/errors";
import { EventModel } from "@/models/event";
import { LandingPageModel } from "@/models/landing-page";
import { getOrganizationAccess } from "@/server/authz";
import {
  beginEventSetupChange,
  finishEventSetupChange,
} from "@/server/services/event-review";
import { revalidateEventSetupProgress } from "@/server/services/event-setup-progress-cache";
import { revalidatePath, updateTag } from "next/cache";
import { cacheTags } from "@/server/cache-tags";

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
      fieldErrors: collectFieldErrors(parsedPage.error.issues, {
        fullPath: true,
        fallbackKey: "sections",
      }),
    };
  }

  await connectDB();
  const event = await EventModel.findOne({
    _id: parsedEventId.data,
    organizationId,
  })
    .select("slug mode")
    .lean();

  if (!event) return { ok: false as const, error: "Event not found" };

  const mode = event.mode === "ONLINE" ? "ONLINE" : "OFFLINE";
  const validatedPage = createLandingPageSaveSchema(mode).safeParse(input);
  if (!validatedPage.success) {
    return {
      ok: false as const,
      error: validatedPage.error.issues[0]?.message ?? "Invalid landing page",
      fieldErrors: collectFieldErrors(validatedPage.error.issues, {
        fullPath: true,
        fallbackKey: "sections",
      }),
    };
  }

  const { heroImageUrl, ...pageData } = validatedPage.data;
  const venueContent = validatedPage.data.sections
    .find((section) => section.type === "venue")
    ?.data.content.trim();
  const contactSection = validatedPage.data.sections.find(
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

  let saved = false;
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
    saved = true;
  } finally {
    await finishEventSetupChange(
      parsedEventId.data,
      organizationId,
      saved ? "landing" : undefined,
    );
  }

  revalidateEventSetupProgress(parsedEventId.data);
  updateTag(cacheTags.publicEventLanding(event.slug));
  updateTag(cacheTags.publishedEvents);
  updateTag(cacheTags.eventOverview(parsedEventId.data));
  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "overview"),
  );
  revalidatePath(routes.public.event(event.slug));
  return { ok: true as const, data: { id: parsedEventId.data } };
}
