"use server";

import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { slugify } from "@/lib/utils";
import {
  eventIdSchema,
  eventMediaSchema,
  eventSchema,
} from "@/lib/validations/event";
import { collectFieldErrors } from "@/lib/validations/errors";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { LandingPageModel } from "@/models/landing-page";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getOrganizationAccess } from "@/server/authz";
import { notifyEventCancellation } from "@/server/services/event-cancellation";
import { createEventWithDefaults } from "@/server/services/event-creation";
import { getOwnedEventPublishReadiness } from "@/server/services/event-publish-readiness";
import { isEventReviewCurrent } from "@/server/services/event-review";
import { revalidateEventSetupProgress } from "@/server/services/event-setup-progress-cache";
import { withEventCapacityLock } from "@/server/services/ticket-capacity-lock";
import { revalidatePath, updateTag } from "next/cache";
import { cacheTags } from "@/server/cache-tags";
import { z } from "zod";

const eventEditStepSchema = z.enum(["details", "media"]);

/** Converts a local event date-time into its persisted India Standard Time instant. */
function toIstDate(value: string) {
  return new Date(`${value}:00+05:30`);
}

async function tryCreateEventWithSlug(
  orgId: string,
  data: ReturnType<typeof eventSchema.parse>,
  slug: string,
) {
  const event = await createEventWithDefaults({
    eventData: {
      ...data,
      registrationStart: data.registrationStart
        ? toIstDate(data.registrationStart)
        : undefined,
      registrationEnd: data.registrationEnd
        ? toIstDate(data.registrationEnd)
        : undefined,
    },
    organizationId: orgId,
    slug,
    ticketQuantity: data.maxRegistrations ?? 100,
  });
  updateTag(cacheTags.orgEvents(orgId));
  updateTag(cacheTags.orgDashboard(orgId));
  updateTag(cacheTags.adminSummary);
  revalidatePath(routes.dashboard.home, "layout");
  revalidatePath(routes.dashboard.events.list);
  return { ok: true as const, data: { id: event.id, slug: event.slug } };
}

async function createEventWithCandidateSlugs(
  orgId: string,
  data: ReturnType<typeof eventSchema.parse>,
  [slug, ...remainingSlugs]: string[],
): Promise<
  | { ok: true; data: { id: string; slug: string } }
  | { ok: false; error: string }
> {
  if (!slug) {
    return {
      ok: false as const,
      error: "Could not create a unique event link. Please try again.",
    };
  }
  try {
    return await tryCreateEventWithSlug(orgId, data, slug);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    return createEventWithCandidateSlugs(orgId, data, remainingSlugs);
  }
}

/** Validates and creates an event, retrying when a generated public slug collides. */
export async function createEvent(input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid event details",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };

  try {
    await connectDB();
    const base = slugify(parsed.data.name) || "event";
    const candidates = Array.from({ length: 5 }, (_, index) =>
      index === 0 ? base : `${base}-${index}`,
    );
    const existing = await EventModel.find({ slug: { $in: candidates } })
      .select("slug")
      .lean();
    const takenSlugs = new Set(existing.map((item) => item.slug));
    const availableSlugs = candidates.filter((slug) => !takenSlugs.has(slug));
    return await createEventWithCandidateSlugs(
      access.organizationId,
      parsed.data,
      availableSlugs,
    );
  } catch {
    return {
      ok: false as const,
      error: "Could not create event. Please try again.",
    };
  }
}

/** Identifies MongoDB duplicate-key errors so slug collisions can be retried. */
function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

const optionalUnsettableStringKeys = [
  "venue",
  "meetingLink",
  "bannerUrl",
  "logoUrl",
  "promotionalVideoUrl",
] as const;

const optionalContactStringKeys = [
  "organizerName",
  "contactEmail",
  "contactPhone",
] as const;

/** Builds the Mongo update operators while preserving optional-field unset behavior. */
function buildEventUpdatePatch(input: ReturnType<typeof eventSchema.parse>) {
  const {
    venue,
    meetingLink,
    organizerName,
    contactEmail,
    contactPhone,
    bannerUrl,
    logoUrl,
    promotionalVideoUrl,
    registrationStart,
    registrationEnd,
    maxRegistrations,
    ...eventDetails
  } = input;

  const optionalValues: Record<string, string | undefined> = {
    venue,
    meetingLink,
    organizerName,
    contactEmail,
    contactPhone,
    bannerUrl,
    logoUrl,
    promotionalVideoUrl,
  };
  const $set: Record<string, unknown> = { ...eventDetails };
  const $unset: Record<string, 1> = {};

  for (const key of optionalUnsettableStringKeys) {
    if (optionalValues[key]) $set[key] = optionalValues[key];
    else $unset[key] = 1;
  }
  for (const key of optionalContactStringKeys) {
    if (optionalValues[key]) $set[key] = optionalValues[key];
  }
  if (registrationStart) $set.registrationStart = toIstDate(registrationStart);
  else $unset.registrationStart = 1;
  if (registrationEnd) $set.registrationEnd = toIstDate(registrationEnd);
  else $unset.registrationEnd = 1;
  if (maxRegistrations !== undefined) $set.maxRegistrations = maxRegistrations;
  else $unset.maxRegistrations = 1;

  return { $set, $unset, maxRegistrations };
}

function preserveDetailsMediaFields(
  step: "details" | "media",
  data: ReturnType<typeof eventSchema.parse>,
  existing: {
    maxRegistrations?: number | null;
    registrationStart?: Date | null;
    registrationEnd?: Date | null;
  },
  $unset: Record<string, 1>,
) {
  if (step !== "details") return;
  if (
    data.maxRegistrations === undefined &&
    existing.maxRegistrations != null
  ) {
    delete $unset.maxRegistrations;
  }
  if (!data.registrationStart && existing.registrationStart) {
    delete $unset.registrationStart;
  }
  if (!data.registrationEnd && existing.registrationEnd) {
    delete $unset.registrationEnd;
  }
}

async function validateEventMaxRegistrations(
  eventId: string,
  existingRegistrationCount: number,
  maxRegistrations: number | undefined,
) {
  if (maxRegistrations === undefined) {
    return { ok: true as const, registrationCount: existingRegistrationCount };
  }

  const registrationCount = Math.max(
    existingRegistrationCount,
    await RegistrationModel.countDocuments({ eventId }),
  );
  if (registrationCount > maxRegistrations) {
    const message =
      "Maximum registrations cannot be lower than registrations already received";
    return {
      ok: false as const,
      error: message,
      fieldErrors: { maxRegistrations: message } as Record<string, string>,
    };
  }

  const activeCategories = await TicketCategoryModel.find({
    eventId,
    isActive: { $ne: false },
  })
    .select("quantity")
    .lean();
  const activeTicketCapacity = activeCategories.reduce(
    (sum, category) => sum + category.quantity,
    0,
  );
  if (maxRegistrations < activeTicketCapacity) {
    const message = `Maximum registrations (${maxRegistrations}) cannot be lower than active ticket capacity (${activeTicketCapacity}). Reduce ticket quantities first.`;
    return {
      ok: false as const,
      error: message,
      fieldErrors: { maxRegistrations: message } as Record<string, string>,
    };
  }

  return { ok: true as const, registrationCount };
}

/** Updates an owned event and keeps its registration limit consistent with existing signups. */
export async function updateEvent(
  eventId: unknown,
  input: unknown,
  stepInput: unknown = "details",
) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const orgId = access.organizationId;

  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  const parsedStep = eventEditStepSchema.safeParse(stepInput);
  if (!parsedStep.success) {
    return { ok: false as const, error: "Invalid event setup step" };
  }

  const schema = parsedStep.data === "media" ? eventMediaSchema : eventSchema;
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid event details",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };
  }

  await connectDB();

  const lockResult = await withEventCapacityLock(
    parsedEventId.data,
    orgId,
    async () => {
      const { $set, $unset, maxRegistrations } = buildEventUpdatePatch(
        parsed.data,
      );
      const existing = await EventModel.findOne({
        _id: parsedEventId.data,
        organizationId: orgId,
      })
        .select(
          "registrationCount maxRegistrations registrationStart registrationEnd",
        )
        .lean();
      if (!existing) {
        return { ok: false as const, error: "Event not found" };
      }

      // Never let a Details-step save clear previously saved registration limits or windows.
      preserveDetailsMediaFields(
        parsedStep.data,
        parsed.data,
        existing,
        $unset,
      );

      const capacityCheck = await validateEventMaxRegistrations(
        parsedEventId.data,
        existing.registrationCount ?? 0,
        maxRegistrations,
      );
      if (!capacityCheck.ok) {
        return capacityCheck;
      }
      const { registrationCount } = capacityCheck;

      const event = await EventModel.findOneAndUpdate(
        {
          _id: parsedEventId.data,
          organizationId: orgId,
          ...(maxRegistrations !== undefined
            ? {
                $expr: {
                  $lte: [
                    { $ifNull: ["$registrationCount", 0] },
                    maxRegistrations,
                  ],
                },
              }
            : {}),
        },
        {
          $set: {
            ...$set,
            [`setupProgress.${parsedStep.data}`]: "completed",
          },
          $unset: {
            ...$unset,
            reviewedSetupRevision: 1,
            reviewedBy: 1,
            reviewedAt: 1,
          },
          $inc: { setupRevision: 1 },
          ...(maxRegistrations !== undefined
            ? { $max: { registrationCount } }
            : {}),
        },
        { returnDocument: "after", runValidators: true },
      )
        .select("slug")
        .lean();

      if (!event) {
        const latest = await EventModel.findOne({
          _id: parsedEventId.data,
          organizationId: orgId,
        })
          .select("registrationCount")
          .lean();
        if (!latest) {
          return { ok: false as const, error: "Event not found" };
        }
        if (
          maxRegistrations !== undefined &&
          (latest.registrationCount ?? 0) > maxRegistrations
        ) {
          return {
            ok: false as const,
            error:
              "Maximum registrations cannot be lower than registrations already received",
          };
        }
        return {
          ok: false as const,
          error: "Event could not be updated. Please try again.",
        };
      }

      updateTag(cacheTags.orgEvents(orgId));
      updateTag(cacheTags.orgDashboard(orgId));
      updateTag(cacheTags.eventOverview(parsedEventId.data));
      updateTag(cacheTags.publicEventLanding(event.slug));
      updateTag(cacheTags.publishedEvents);
      revalidatePath(routes.dashboard.home);
      revalidatePath(
        routes.dashboard.events.section(parsedEventId.data, "overview"),
      );
      revalidateEventSetupProgress(parsedEventId.data);
      revalidatePath(routes.public.event(event.slug));
      return { ok: true as const, data: { id: parsedEventId.data } };
    },
  );

  if (!lockResult.ok) {
    return {
      ok: false as const,
      error:
        lockResult.reason === "NOT_FOUND"
          ? "Event not found"
          : "Another event capacity update is in progress. Please try again.",
    };
  }
  return lockResult.value;
}

/** Refreshes dashboard and public routes affected by an event status change. */
function revalidateEventStatus(
  eventId: string,
  slug: string,
  organizationId: string,
) {
  updateTag(cacheTags.publishedEvents);
  updateTag(cacheTags.orgEvents(organizationId));
  updateTag(cacheTags.orgDashboard(organizationId));
  updateTag(cacheTags.eventOverview(eventId));
  updateTag(cacheTags.publicEventLanding(slug));
  updateTag(cacheTags.adminSummary);
  revalidatePath(routes.dashboard.home);
  revalidatePath(routes.dashboard.events.section(eventId, "overview"));
  revalidateEventSetupProgress(eventId);
  revalidatePath(routes.public.event(slug));
}

/** Records that the organization reviewed the current, publish-ready setup. */
export async function markEventReviewComplete(input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };

  const parsedEventId = eventIdSchema.safeParse(input);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  await connectDB();
  const readiness = await getOwnedEventPublishReadiness(
    parsedEventId.data,
    access.organizationId,
  );
  if (!readiness) {
    return { ok: false as const, error: "Event not found" };
  }
  if (readiness.event.status === "CANCELLED") {
    return {
      ok: false as const,
      error: "A cancelled event cannot be marked as reviewed",
    };
  }
  if (!readiness.ready) {
    return {
      ok: false as const,
      error:
        readiness.missing[0]?.message ??
        "Complete the required event setup before marking it reviewed",
    };
  }

  const setupRevision = readiness.event.setupRevision ?? 0;
  const revisionFilter =
    setupRevision === 0 && readiness.event.setupRevision === undefined
      ? {
          $or: [{ setupRevision: 0 }, { setupRevision: { $exists: false } }],
        }
      : { setupRevision };
  const noPendingSetupChanges = {
    $or: [
      { setupChangesPending: 0 },
      { setupChangesPending: { $exists: false } },
    ],
  };
  const event = await EventModel.findOneAndUpdate(
    {
      _id: parsedEventId.data,
      organizationId: access.organizationId,
      status: { $ne: "CANCELLED" },
      $and: [revisionFilter, noPendingSetupChanges],
    },
    {
      $set: {
        setupRevision,
        reviewedSetupRevision: setupRevision,
        reviewedBy: access.organizationId,
        reviewedAt: new Date(),
      },
    },
    { returnDocument: "after", runValidators: true },
  )
    .select("slug")
    .lean();

  if (!event) {
    return {
      ok: false as const,
      error: "Event setup changed during review. Reload and review it again.",
    };
  }

  revalidateEventSetupProgress(parsedEventId.data);
  return { ok: true as const };
}

/** Publishes an owned draft or closed event and refreshes its related routes. */
export async function publishEvent(input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const orgId = access.organizationId;
  const parsedEventId = eventIdSchema.safeParse(input);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }
  await connectDB();
  const readiness = await getOwnedEventPublishReadiness(
    parsedEventId.data,
    orgId,
  );
  if (!readiness) {
    return {
      ok: false as const,
      error: "Event not found or cannot be published",
    };
  }
  if (!readiness.ready) {
    return {
      ok: false as const,
      error:
        readiness.missing[0]?.message ??
        "Complete all required fields before publishing.",
    };
  }
  if (!isEventReviewCurrent(readiness.event)) {
    return {
      ok: false as const,
      error: "Review the current event setup before publishing.",
    };
  }

  const setupRevision = readiness.event.setupRevision ?? 0;

  const event = await EventModel.findOneAndUpdate(
    {
      _id: parsedEventId.data,
      organizationId: orgId,
      status: { $in: ["DRAFT", "CLOSED"] },
      setupRevision,
      reviewedSetupRevision: setupRevision,
      $or: [
        { setupChangesPending: 0 },
        { setupChangesPending: { $exists: false } },
      ],
    },
    {
      $set: {
        status: "PUBLISHED",
        "setupProgress.publish": "completed",
      },
    },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!event) {
    return {
      ok: false as const,
      error: "Event not found or cannot be published",
    };
  }
  revalidateEventStatus(parsedEventId.data, event.slug, access.organizationId);
  return { ok: true as const };
}

/** Returns a published or closed event to draft status. */
export async function unpublishEvent(input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const orgId = access.organizationId;

  const parsedEventId = eventIdSchema.safeParse(input);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  await connectDB();
  const event = await EventModel.findOneAndUpdate(
    {
      _id: parsedEventId.data,
      organizationId: orgId,
      status: { $in: ["PUBLISHED", "CLOSED"] },
    },
    { status: "DRAFT" },
    { returnDocument: "after", runValidators: true },
  )
    .select("slug")
    .lean();
  if (!event) {
    return {
      ok: false as const,
      error: "Event not found or is not currently published",
    };
  }

  revalidateEventStatus(parsedEventId.data, event.slug, access.organizationId);
  return { ok: true as const };
}

/** Closes registrations for an owned event that is currently published. */
export async function closeEventRegistrations(input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const orgId = access.organizationId;

  const parsedEventId = eventIdSchema.safeParse(input);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  await connectDB();
  const event = await EventModel.findOneAndUpdate(
    {
      _id: parsedEventId.data,
      organizationId: orgId,
      status: "PUBLISHED",
    },
    { status: "CLOSED" },
    { returnDocument: "after", runValidators: true },
  )
    .select("slug")
    .lean();
  if (!event) {
    return {
      ok: false as const,
      error: "Event not found or registrations are already closed",
    };
  }

  revalidateEventStatus(parsedEventId.data, event.slug, access.organizationId);
  return { ok: true as const };
}

/** Cancels an owned event, sends cancellation notices, and refreshes its routes. */
export async function cancelEvent(input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const orgId = access.organizationId;

  const parsedEventId = eventIdSchema.safeParse(input);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  await connectDB();
  const event = await EventModel.findOneAndUpdate(
    {
      _id: parsedEventId.data,
      organizationId: orgId,
      status: { $in: ["DRAFT", "PUBLISHED", "CLOSED"] },
    },
    { status: "CANCELLED" },
    { returnDocument: "after", runValidators: true },
  )
    .select("slug name date startTime organizerName contactEmail")
    .lean();
  if (!event) {
    return {
      ok: false as const,
      error: "Event not found or is already cancelled",
    };
  }

  await notifyEventCancellation(event);
  revalidateEventStatus(parsedEventId.data, event.slug, access.organizationId);
  return { ok: true as const };
}

/** Deletes an eligible event and its setup records when no registrations exist. */
export async function deleteOrganizationEvent(input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };

  const parsedEventId = eventIdSchema.safeParse(input);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  try {
    await connectDB();
    const event = await EventModel.findOne({
      _id: parsedEventId.data,
      organizationId: access.organizationId,
      status: { $in: ["DRAFT", "CANCELLED"] },
    })
      .select("slug registrationCount")
      .lean();
    if (!event) {
      return {
        ok: false as const,
        error: "Only your draft or cancelled events can be deleted",
      };
    }

    const registrationCount = await RegistrationModel.countDocuments({
      eventId: event._id,
    });
    if (registrationCount > 0 || (event.registrationCount ?? 0) > 0) {
      return {
        ok: false as const,
        error:
          "Events with registrations cannot be deleted. Cancel the event instead.",
      };
    }

    const deletedEvent = await EventModel.findOneAndDelete({
      _id: event._id,
      organizationId: access.organizationId,
      status: { $in: ["DRAFT", "CANCELLED"] },
      $or: [
        { registrationCount: 0 },
        { registrationCount: { $exists: false } },
      ],
    })
      .select("_id")
      .lean();
    if (!deletedEvent) {
      return {
        ok: false as const,
        error: "The event changed while deleting. Refresh and try again.",
      };
    }

    const cleanupResults = await Promise.allSettled([
      TicketCategoryModel.deleteMany({ eventId: event._id }),
      FormFieldModel.deleteMany({ eventId: event._id }),
      LandingPageModel.deleteOne({ eventId: event._id }),
    ]);
    if (cleanupResults.some((result) => result.status === "rejected")) {
      console.error("Event setup cleanup failed");
    }

    updateTag(cacheTags.publishedEvents);
    updateTag(cacheTags.orgEvents(access.organizationId));
    updateTag(cacheTags.orgDashboard(access.organizationId));
    updateTag(cacheTags.eventOverview(parsedEventId.data));
    updateTag(cacheTags.publicEventLanding(event.slug));
    updateTag(cacheTags.adminSummary);
    revalidatePath(routes.dashboard.home);
    revalidatePath(routes.dashboard.events.list);
    revalidatePath(routes.public.event(event.slug));
    return { ok: true as const };
  } catch {
    return {
      ok: false as const,
      error: "Could not delete the event. Please try again.",
    };
  }
}
