"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { OrganizationModel } from "@/models/organization";

const organizationStatusSchema = z.object({
  organizationId: z.string().regex(/^[\da-f]{24}$/i),
  isActive: z.boolean(),
});

export async function setOrganizationStatus(input: unknown) {
  const parsed = organizationStatusSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: "Invalid organization details" };

  const session = await auth();
  if (session?.user?.role !== "ADMIN" || !session.user.orgId)
    return { ok: false as const, error: "Administrator access is required" };

  try {
    await connectDB();
    const organization = await OrganizationModel.findOneAndUpdate(
      { _id: parsed.data.organizationId, role: "ORG" },
      { isActive: parsed.data.isActive },
      { new: true },
    )
      .select("_id isActive")
      .lean();
    if (!organization)
      return { ok: false as const, error: "Organization not found" };

    revalidatePath("/dashboard/admin/organizations");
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

export async function takeDownEvent(input: unknown) {
  const parsed = eventTakedownSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: "Invalid event details" };

  const session = await auth();
  if (session?.user?.role !== "ADMIN" || !session.user.orgId)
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
      .select("slug")
      .lean();
    if (!event)
      return {
        ok: false as const,
        error: "This event is no longer available for takedown.",
      };

    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/admin/events");
    revalidatePath(`/event/${event.slug}`);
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
