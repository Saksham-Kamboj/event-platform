"use server";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { eventIdSchema, eventSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { TicketCategoryModel } from "@/models/ticket-category";
import { FormFieldModel } from "@/models/form-field";
import { LandingPageModel } from "@/models/landing-page";
import { slugify } from "@/lib/utils";
import { revalidatePath } from "next/cache";
function toIstDate(value: string) {
  return new Date(`${value}:00+05:30`);
}

export async function createEvent(input: unknown) {
  const session = await auth();
  const orgId = session?.user?.orgId;
  if (!orgId) return { ok: false as const, error: "Please sign in" };
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid event details",
    };
  try {
    await connectDB();
    const base = slugify(parsed.data.name);
    let slug = base;
    let suffix = 1;
    while (await EventModel.exists({ slug })) {
      slug = `${base}-${suffix++}`;
    }
    const event = await EventModel.create({
      ...parsed.data,
      registrationStart: parsed.data.registrationStart
        ? toIstDate(parsed.data.registrationStart)
        : undefined,
      registrationEnd: parsed.data.registrationEnd
        ? toIstDate(parsed.data.registrationEnd)
        : undefined,
      slug,
      organizationId: orgId,
      status: "DRAFT",
    });
    await Promise.all([
      TicketCategoryModel.create({
        eventId: event._id,
        name: "General Admission",
        quantity: parsed.data.maxRegistrations ?? 100,
        order: 0,
      }),
      FormFieldModel.insertMany([
        {
          eventId: event._id,
          key: "name",
          label: "Full name",
          type: "text",
          required: true,
          order: 0,
        },
        {
          eventId: event._id,
          key: "email",
          label: "Email address",
          type: "email",
          required: true,
          order: 1,
        },
        {
          eventId: event._id,
          key: "phone",
          label: "Phone number",
          type: "phone",
          required: true,
          order: 2,
        },
      ]),
      LandingPageModel.create({
        eventId: event._id,
        headline: event.name,
        subheading: event.description,
        sections: [
          {
            id: "about",
            type: "about",
            visible: true,
            data: { title: "About the event", content: event.description },
          },
          { id: "schedule", type: "schedule", visible: true, data: {} },
          { id: "venue", type: "venue", visible: true, data: {} },
        ],
      }),
    ]);
    revalidatePath("/dashboard");
    return { ok: true as const, data: { id: event.id, slug: event.slug } };
  } catch {
    return {
      ok: false as const,
      error: "Could not create event. Please try again.",
    };
  }
}

export async function updateEvent(eventId: unknown, input: unknown) {
  const session = await auth();
  const orgId = session?.user?.orgId;
  if (!orgId) return { ok: false as const, error: "Please sign in" };

  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid event details",
    };
  }

  await connectDB();

  const {
    venue,
    meetingLink,
    bannerUrl,
    logoUrl,
    promotionalVideoUrl,
    registrationStart,
    registrationEnd,
    maxRegistrations,
    ...eventDetails
  } = parsed.data;
  const $set = {
    ...eventDetails,
    ...(venue ? { venue } : {}),
    ...(meetingLink ? { meetingLink } : {}),
    ...(bannerUrl ? { bannerUrl } : {}),
    ...(logoUrl ? { logoUrl } : {}),
    ...(promotionalVideoUrl ? { promotionalVideoUrl } : {}),
    ...(registrationStart
      ? { registrationStart: toIstDate(registrationStart) }
      : {}),
    ...(registrationEnd ? { registrationEnd: toIstDate(registrationEnd) } : {}),
    ...(maxRegistrations !== undefined ? { maxRegistrations } : {}),
  };
  const $unset = {
    ...(!venue ? { venue: 1 } : {}),
    ...(!meetingLink ? { meetingLink: 1 } : {}),
    ...(!bannerUrl ? { bannerUrl: 1 } : {}),
    ...(!logoUrl ? { logoUrl: 1 } : {}),
    ...(!promotionalVideoUrl ? { promotionalVideoUrl: 1 } : {}),
    ...(!registrationStart ? { registrationStart: 1 } : {}),
    ...(!registrationEnd ? { registrationEnd: 1 } : {}),
    ...(maxRegistrations === undefined ? { maxRegistrations: 1 } : {}),
  };
  const event = await EventModel.findOneAndUpdate(
    { _id: parsedEventId.data, organizationId: orgId },
    { $set, $unset },
    { returnDocument: "after" },
  )
    .select("slug")
    .lean();

  if (!event) {
    return { ok: false as const, error: "Event not found" };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/events/${parsedEventId.data}/overview`);
  revalidatePath(`/dashboard/events/${parsedEventId.data}/settings`);
  revalidatePath(`/event/${event.slug}`);
  return { ok: true as const, data: { id: parsedEventId.data } };
}

export async function publishEvent(input: unknown) {
  const session = await auth();
  const orgId = session?.user?.orgId;
  if (!orgId) return { ok: false as const, error: "Please sign in" };
  const parsedEventId = eventIdSchema.safeParse(input);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }
  await connectDB();
  const event = await EventModel.findOneAndUpdate(
    { _id: parsedEventId.data, organizationId: orgId, status: "DRAFT" },
    { status: "PUBLISHED" },
    { new: true },
  );
  if (!event)
    return {
      ok: false as const,
      error: "Event not found or already published",
    };
  revalidatePath(`/dashboard/events/${parsedEventId.data}/overview`);
  revalidatePath(`/event/${event.slug}`);
  return { ok: true as const };
}
