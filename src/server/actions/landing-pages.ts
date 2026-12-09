"use server";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { landingPageSchema } from "@/lib/validations/landing-page";
import { EventModel } from "@/models/event";
import { LandingPageModel } from "@/models/landing-page";
import { revalidatePath } from "next/cache";

export async function saveLandingPage(eventId: unknown, input: unknown) {
  const session = await auth();
  const organizationId = session?.user?.orgId;
  if (!organizationId) return { ok: false as const, error: "Please sign in" };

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
  await LandingPageModel.findOneAndUpdate(
    { eventId: parsedEventId.data },
    {
      $set: {
        ...pageData,
        ...(heroImageUrl ? { heroImageUrl } : {}),
      },
      ...(!heroImageUrl ? { $unset: { heroImageUrl: 1 } } : {}),
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  revalidatePath(`/dashboard/events/${parsedEventId.data}/builder`);
  revalidatePath(`/event/${event.slug}`);
  return { ok: true as const, data: { id: parsedEventId.data } };
}
