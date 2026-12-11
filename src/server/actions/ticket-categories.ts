"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cacheTags } from "@/server/cache-tags";
import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { eventIdSchema } from "@/lib/validations/event";
import {
  ticketCategoryInputSchema,
  ticketCategoryStatusSchema,
} from "@/lib/validations/ticket-category";
import { collectFieldErrors } from "@/lib/validations/errors";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getOrganizationAccess } from "@/server/authz";
import {
  beginEventSetupChange,
  finishEventSetupChange,
} from "@/server/services/event-review";
import { revalidateEventSetupProgress } from "@/server/services/event-setup-progress-cache";
import {
  deleteTicketCategoryLifecycle,
  setTicketCategoryActiveLifecycle,
  validateTicketCapacityLimit,
  type LifecycleTicketCategory,
  type TicketCategoryLifecycleStore,
} from "@/server/services/ticket-category-lifecycle";
import { withEventCapacityLock } from "@/server/services/ticket-capacity-lock";

/** Converts or formats ticket category for its consumer. */
function serializeTicketCategory(
  category: {
    _id: unknown;
    name: string;
    description?: string | null;
    quantity: number;
    soldCount?: number | null;
    isActive?: boolean | null;
    order?: number | null;
  },
  index = 0,
): LifecycleTicketCategory {
  return {
    id: String(category._id),
    name: category.name,
    description: category.description ?? "",
    quantity: category.quantity,
    soldCount: category.soldCount ?? 0,
    isActive: category.isActive !== false,
    order: category.order ?? index,
  };
}

/** Refreshes the ticket category paths routes after its data changes. */
function revalidateTicketCategoryPaths(eventId: string, slug: string) {
  revalidateEventSetupProgress(eventId);
  updateTag(cacheTags.eventOverview(eventId));
  updateTag(cacheTags.publicEventLanding(slug));
  revalidatePath(routes.dashboard.events.section(eventId, "overview"));
  revalidatePath(routes.dashboard.events.section(eventId, "participants"));
  revalidatePath(routes.public.event(slug));
}

const ticketCategoryLifecycleStore: TicketCategoryLifecycleStore = {
  /** Returns the owned event value or record to its caller. */
  async getOwnedEvent(eventId, organizationId) {
    const event = await EventModel.findOne({ _id: eventId, organizationId })
      .select("slug status maxRegistrations")
      .lean();
    return event
      ? {
          id: String(event._id),
          slug: event.slug,
          status: event.status,
          maxRegistrations: event.maxRegistrations ?? null,
        }
      : null;
  },
  /** Loads the event categories in their configured order. */
  async listCategories(eventId) {
    const categories = await TicketCategoryModel.find({ eventId })
      .sort({ order: 1 })
      .lean();
    return categories.map((category, index) =>
      serializeTicketCategory(category, index),
    );
  },
  /** Counts registrations assigned to the specified category. */
  async countRegistrations(eventId, categoryId) {
    return RegistrationModel.countDocuments({
      eventId,
      ticketCategoryId: categoryId,
    });
  },
  /** Deletes the empty category record and associated data when applicable. */
  async deleteEmptyCategory(eventId, categoryId) {
    if (!(await beginEventSetupChange(eventId))) return false;
    let deleted = false;
    try {
      const result = await TicketCategoryModel.findOneAndDelete({
        _id: categoryId,
        eventId,
        $or: [{ soldCount: 0 }, { soldCount: { $exists: false } }],
      })
        .select("_id")
        .lean();
      deleted = Boolean(result);
      return deleted;
    } finally {
      await finishEventSetupChange(
        eventId,
        undefined,
        deleted ? "tickets" : undefined,
      );
    }
  },
  /** Updates the category active value. */
  async setCategoryActive(eventId, categoryId, isActive) {
    if (!(await beginEventSetupChange(eventId))) return null;
    let updatedCategory: LifecycleTicketCategory | null = null;
    try {
      const updated = await TicketCategoryModel.findOneAndUpdate(
        { _id: categoryId, eventId },
        { $set: { isActive } },
        { returnDocument: "after", runValidators: true },
      ).lean();
      updatedCategory = updated ? serializeTicketCategory(updated) : null;
      return updatedCategory;
    } finally {
      await finishEventSetupChange(
        eventId,
        undefined,
        updatedCategory ? "tickets" : undefined,
      );
    }
  },
};

/** Identifies MongoDB duplicate-key errors so category name conflicts can be reported. */
function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

type CategorySnapshot = {
  _id: unknown;
  name: string;
  order: number;
  soldCount?: number | null;
  quantity: number;
  isActive?: boolean | null;
};

async function validateTicketCategorySave({
  eventId,
  parsedCategoryId,
  name,
  quantity,
  maxRegistrations,
  categories,
}: {
  eventId: string;
  parsedCategoryId?: string;
  name: string;
  quantity: number;
  maxRegistrations: number | null;
  categories: CategorySnapshot[];
}) {
  const existing = parsedCategoryId
    ? categories.find((category) => String(category._id) === parsedCategoryId)
    : undefined;
  if (parsedCategoryId && !existing) {
    return { ok: false as const, error: "Ticket category not found" };
  }

  const normalizedName = name.toLowerCase();
  const hasDuplicate = categories.some(
    (category) =>
      String(category._id) !== parsedCategoryId &&
      category.name.toLowerCase() === normalizedName,
  );
  if (hasDuplicate) {
    const message = "A ticket category with this name already exists";
    return {
      ok: false as const,
      error: message,
      fieldErrors: { name: message },
    };
  }

  const registeredCount = existing
    ? await RegistrationModel.countDocuments({
        eventId,
        ticketCategoryId: parsedCategoryId,
      })
    : 0;
  const effectiveSoldCount = existing
    ? Math.max(existing.soldCount ?? 0, registeredCount)
    : 0;
  if (existing && quantity < effectiveSoldCount) {
    const message = `Quantity cannot be lower than ${effectiveSoldCount} tickets already sold`;
    return {
      ok: false as const,
      error: message,
      fieldErrors: { quantity: message },
    };
  }

  const capacityCheck = validateTicketCapacityLimit({
    maxRegistrations,
    categories: categories.map((category) => ({
      id: String(category._id),
      quantity: category.quantity,
      isActive: category.isActive !== false,
    })),
    categoryId: parsedCategoryId,
    quantity,
    isActive: existing ? existing.isActive !== false : true,
  });
  if (!capacityCheck.ok) {
    return {
      ok: false as const,
      error: capacityCheck.error,
      fieldErrors: { quantity: capacityCheck.error },
    };
  }

  return { ok: true as const, existing };
}

/** Validates and saves the ticket category data. */
export async function saveTicketCategory(
  eventId: unknown,
  categoryId: unknown,
  input: unknown,
) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const organizationId = access.organizationId;

  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  let parsedCategoryId: string | undefined;
  if (categoryId !== null && categoryId !== undefined && categoryId !== "") {
    const parsedId = eventIdSchema.safeParse(categoryId);
    if (!parsedId.success) {
      return { ok: false as const, error: "Invalid ticket category" };
    }
    parsedCategoryId = parsedId.data;
  }

  const parsedInput = ticketCategoryInputSchema.safeParse(input);
  if (!parsedInput.success) {
    return {
      ok: false as const,
      error: parsedInput.error.issues[0]?.message ?? "Invalid ticket category",
      fieldErrors: collectFieldErrors(parsedInput.error.issues),
    };
  }

  await connectDB();
  const lockResult = await withEventCapacityLock(
    parsedEventId.data,
    organizationId,
    async () => {
      const event = await EventModel.findOne({
        _id: parsedEventId.data,
        organizationId,
      })
        .select("slug maxRegistrations")
        .lean();
      if (!event) return { ok: false as const, error: "Event not found" };

      const categories = await TicketCategoryModel.find({
        eventId: parsedEventId.data,
      })
        .select("_id name order soldCount quantity isActive")
        .lean();
      const validation = await validateTicketCategorySave({
        eventId: parsedEventId.data,
        parsedCategoryId,
        name: parsedInput.data.name,
        quantity: parsedInput.data.quantity,
        maxRegistrations: event.maxRegistrations ?? null,
        categories,
      });
      if (!validation.ok) return validation;
      const { existing } = validation;

      if (!(await beginEventSetupChange(parsedEventId.data, organizationId))) {
        return { ok: false as const, error: "Event not found" };
      }

      let saved = false;
      try {
        const category = existing
          ? await TicketCategoryModel.findOneAndUpdate(
              {
                _id: parsedCategoryId,
                eventId: parsedEventId.data,
                $expr: {
                  $lte: [
                    { $ifNull: ["$soldCount", 0] },
                    parsedInput.data.quantity,
                  ],
                },
              },
              {
                $set: {
                  name: parsedInput.data.name,
                  description: parsedInput.data.description ?? "",
                  quantity: parsedInput.data.quantity,
                },
              },
              { returnDocument: "after", runValidators: true },
            ).lean()
          : await TicketCategoryModel.create({
              eventId: parsedEventId.data,
              name: parsedInput.data.name,
              description: parsedInput.data.description,
              quantity: parsedInput.data.quantity,
              order:
                Math.max(
                  -1,
                  ...categories.map((category) => category.order ?? -1),
                ) + 1,
            });

        if (!category) {
          return {
            ok: false as const,
            error: "Tickets were sold while saving. Reload and try again.",
          };
        }

        saved = true;
        revalidateTicketCategoryPaths(parsedEventId.data, event.slug);
        return {
          ok: true as const,
          data: serializeTicketCategory(category),
        };
      } catch (error) {
        if (isDuplicateKeyError(error)) {
          return {
            ok: false as const,
            error: "A ticket category with this name already exists",
            fieldErrors: {
              name: "A ticket category with this name already exists",
            },
          };
        }
        throw error;
      } finally {
        await finishEventSetupChange(
          parsedEventId.data,
          organizationId,
          saved ? "tickets" : undefined,
        );
      }
    },
  );
  if (!lockResult.ok) {
    return {
      ok: false as const,
      error:
        lockResult.reason === "NOT_FOUND"
          ? "Event not found"
          : "Another ticket update is in progress. Please try again.",
    };
  }
  return lockResult.value;
}

/** Deletes the ticket category record and associated data when applicable. */
export async function deleteTicketCategory(
  eventId: unknown,
  categoryId: unknown,
) {
  const access = await getOrganizationAccess();
  if (!access) {
    return { ok: false as const, error: "Organization access is required" };
  }

  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  const parsedCategoryId = eventIdSchema.safeParse(categoryId);
  if (!parsedCategoryId.success) {
    return { ok: false as const, error: "Invalid ticket category" };
  }

  await connectDB();
  const lockResult = await withEventCapacityLock(
    parsedEventId.data,
    access.organizationId,
    () =>
      deleteTicketCategoryLifecycle(
        parsedEventId.data,
        access.organizationId,
        parsedCategoryId.data,
        ticketCategoryLifecycleStore,
      ),
  );
  if (!lockResult.ok) {
    return {
      ok: false as const,
      error:
        lockResult.reason === "NOT_FOUND"
          ? "Event not found"
          : "Another ticket update is in progress. Please try again.",
    };
  }
  const result = lockResult.value;
  if (!result.ok) return result;

  revalidateTicketCategoryPaths(parsedEventId.data, result.data.eventSlug);
  return { ok: true as const, data: { id: result.data.id } };
}

/** Updates the ticket category active value. */
export async function setTicketCategoryActive(
  eventId: unknown,
  categoryId: unknown,
  input: unknown,
) {
  const access = await getOrganizationAccess();
  if (!access) {
    return { ok: false as const, error: "Organization access is required" };
  }

  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  const parsedCategoryId = eventIdSchema.safeParse(categoryId);
  if (!parsedCategoryId.success) {
    return { ok: false as const, error: "Invalid ticket category" };
  }

  const parsedInput = ticketCategoryStatusSchema.safeParse(input);
  if (!parsedInput.success) {
    return { ok: false as const, error: "Invalid ticket category status" };
  }

  await connectDB();
  const lockResult = await withEventCapacityLock(
    parsedEventId.data,
    access.organizationId,
    () =>
      setTicketCategoryActiveLifecycle(
        parsedEventId.data,
        access.organizationId,
        parsedCategoryId.data,
        parsedInput.data.isActive,
        ticketCategoryLifecycleStore,
      ),
  );
  if (!lockResult.ok) {
    return {
      ok: false as const,
      error:
        lockResult.reason === "NOT_FOUND"
          ? "Event not found"
          : "Another ticket update is in progress. Please try again.",
    };
  }
  const result = lockResult.value;
  if (!result.ok) return result;

  revalidateTicketCategoryPaths(parsedEventId.data, result.data.eventSlug);
  return { ok: true as const, data: result.data.category };
}
