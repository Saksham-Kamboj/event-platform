"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cacheTags } from "@/server/cache-tags";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { LandingPageModel } from "@/models/landing-page";
import { OrganizationModel } from "@/models/organization";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getAdminAccess } from "@/server/authz";
import { notifyEventCancellation } from "@/server/services/event-cancellation";

const organizationStatusSchema = z.object({
  organizationId: z.string().regex(/^[\da-f]{24}$/i),
  isActive: z.boolean(),
});

/** Updates the organization status value. */
export async function setOrganizationStatus(input: unknown) {
  const parsed = organizationStatusSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: "Invalid organization details" };

  if (!(await getAdminAccess()))
    return { ok: false as const, error: "Administrator access is required" };

  try {
    await connectDB();
    const organization = await OrganizationModel.findOneAndUpdate(
      { _id: parsed.data.organizationId, role: "ORG" },
      { isActive: parsed.data.isActive },
      { returnDocument: "after" },
    )
      .select("_id isActive")
      .lean();
    if (!organization)
      return { ok: false as const, error: "Organization not found" };

    updateTag(cacheTags.adminSummary);
    updateTag(cacheTags.publishedEvents);
    revalidatePath(routes.dashboard.admin.organizations);
    return { ok: true as const, data: { isActive: organization.isActive } };
  } catch (error) {
    console.error(
      "Organization status update failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return {
      ok: false as const,
      error: "Could not update the organization. Please try again.",
    };
  }
}

const eventTakedownSchema = z.object({
  eventId: z.string().regex(/^[\da-f]{24}$/i),
});

/** Takes an event down from public availability after administrator authorization. */
export async function takeDownEvent(input: unknown) {
  const parsed = eventTakedownSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: "Invalid event details" };

  if (!(await getAdminAccess()))
    return { ok: false as const, error: "Administrator access is required" };

  try {
    await connectDB();
    const event = await EventModel.findOneAndUpdate(
      {
        _id: parsed.data.eventId,
        status: { $in: ["PUBLISHED", "CLOSED"] },
      },
      { status: "CANCELLED" },
      { returnDocument: "after" },
    )
      .select("slug name date startTime organizerName contactEmail")
      .lean();
    if (!event)
      return {
        ok: false as const,
        error: "This event is no longer available for takedown.",
      };

    await notifyEventCancellation(event);
    updateTag(cacheTags.adminSummary);
    updateTag(cacheTags.publishedEvents);
    updateTag(cacheTags.publicEventLanding(event.slug));
    updateTag(cacheTags.eventOverview(parsed.data.eventId));
    revalidatePath(routes.dashboard.admin.home);
    revalidatePath(routes.dashboard.admin.events);
    revalidatePath(routes.public.event(event.slug));
    return { ok: true as const };
  } catch (error) {
    console.error(
      "Event takedown failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return {
      ok: false as const,
      error: "Could not take down the event. Please try again.",
    };
  }
}

/** Deletes the cancelled event record and associated data when applicable. */
export async function deleteCancelledEvent(input: unknown) {
  const parsed = eventTakedownSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: "Invalid event details" };

  if (!(await getAdminAccess()))
    return { ok: false as const, error: "Administrator access is required" };

  try {
    await connectDB();
    const event = await EventModel.findOne({
      _id: parsed.data.eventId,
      status: "CANCELLED",
    })
      .select("slug registrationCount")
      .lean();
    if (!event)
      return {
        ok: false as const,
        error: "Only cancelled events can be deleted by an administrator",
      };

    const registrationCount = await RegistrationModel.countDocuments({
      eventId: event._id,
    });
    if (registrationCount > 0 || (event.registrationCount ?? 0) > 0)
      return {
        ok: false as const,
        error: "Events with registrations cannot be deleted",
      };

    const deletedEvent = await EventModel.findOneAndDelete({
      _id: event._id,
      status: "CANCELLED",
      $or: [
        { registrationCount: 0 },
        { registrationCount: { $exists: false } },
      ],
    })
      .select("_id")
      .lean();
    if (!deletedEvent)
      return {
        ok: false as const,
        error: "The event changed while deleting. Refresh and try again.",
      };

    const cleanupResults = await Promise.allSettled([
      TicketCategoryModel.deleteMany({ eventId: event._id }),
      FormFieldModel.deleteMany({ eventId: event._id }),
      LandingPageModel.deleteOne({ eventId: event._id }),
    ]);
    if (cleanupResults.some((result) => result.status === "rejected")) {
      console.error("Event setup cleanup failed");
    }

    updateTag(cacheTags.adminSummary);
    updateTag(cacheTags.publishedEvents);
    updateTag(cacheTags.publicEventLanding(event.slug));
    updateTag(cacheTags.eventOverview(parsed.data.eventId));
    revalidatePath(routes.dashboard.admin.home);
    revalidatePath(routes.dashboard.admin.events);
    revalidatePath(routes.dashboard.events.list);
    revalidatePath(routes.public.event(event.slug));
    return { ok: true as const };
  } catch (error) {
    console.error(
      "Cancelled event deletion failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return {
      ok: false as const,
      error: "Could not delete the event. Please try again.",
    };
  }
}
