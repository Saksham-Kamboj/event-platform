import { acceptsRegistrations, type EventStatus } from "@/lib/event-status";

export type LifecycleEvent = {
  id: string;
  slug: string;
  status: EventStatus;
  maxRegistrations?: number | null;
};

export type LifecycleTicketCategory = {
  id: string;
  name: string;
  description: string;
  quantity: number;
  soldCount: number;
  isActive: boolean;
  order: number;
};

export type TicketCategoryLifecycleStore = {
  getOwnedEvent(
    eventId: string,
    organizationId: string,
  ): Promise<LifecycleEvent | null>;
  listCategories(eventId: string): Promise<LifecycleTicketCategory[]>;
  countRegistrations(eventId: string, categoryId: string): Promise<number>;
  deleteEmptyCategory(eventId: string, categoryId: string): Promise<boolean>;
  setCategoryActive(
    eventId: string,
    categoryId: string,
    isActive: boolean,
  ): Promise<LifecycleTicketCategory | null>;
};

/** Sums the quantities of active ticket categories, optionally excluding one category. */
export function getActiveTicketCapacity(
  categories: Pick<LifecycleTicketCategory, "id" | "quantity" | "isActive">[],
  excludedCategoryId?: string,
) {
  return categories.reduce((sum, category) => {
    if (!category.isActive || category.id === excludedCategoryId) return sum;
    return sum + category.quantity;
  }, 0);
}

/** Validates whether an active category quantity stays within the event-wide maximum. */
export function validateTicketCapacityLimit({
  maxRegistrations,
  categories,
  categoryId,
  quantity,
  isActive,
}: {
  maxRegistrations: number | null | undefined;
  categories: Pick<LifecycleTicketCategory, "id" | "quantity" | "isActive">[];
  categoryId?: string;
  quantity: number;
  isActive: boolean;
}) {
  const otherActiveCapacity = getActiveTicketCapacity(categories, categoryId);
  const nextActiveCapacity = isActive
    ? otherActiveCapacity + quantity
    : otherActiveCapacity;
  const remainingCapacity =
    maxRegistrations === undefined || maxRegistrations === null
      ? null
      : Math.max(0, maxRegistrations - otherActiveCapacity);

  if (
    maxRegistrations !== undefined &&
    maxRegistrations !== null &&
    isActive &&
    nextActiveCapacity > maxRegistrations
  ) {
    return {
      ok: false as const,
      remainingCapacity,
      nextActiveCapacity,
      error: `Active ticket capacity (${nextActiveCapacity}) cannot exceed the event-wide maximum of ${maxRegistrations} (${remainingCapacity} remaining).`,
    };
  }

  return {
    ok: true as const,
    remainingCapacity,
    nextActiveCapacity,
  };
}

/** Checks whether a ticket category is active and has tickets available. */
export function isUsableTicketCategory(
  category: Pick<
    LifecycleTicketCategory,
    "isActive" | "quantity" | "soldCount"
  >,
) {
  return category.isActive && category.quantity > category.soldCount;
}

/** Checks whether another active category will remain after the requested change. */
function hasOtherActiveCategory(
  categories: LifecycleTicketCategory[],
  excludedCategoryId: string,
) {
  return categories.some(
    (category) => category.id !== excludedCategoryId && category.isActive,
  );
}

/** Checks whether another usable category will remain after the requested change. */
function hasOtherUsableCategory(
  categories: LifecycleTicketCategory[],
  excludedCategoryId: string,
) {
  return categories.some(
    (category) =>
      category.id !== excludedCategoryId && isUsableTicketCategory(category),
  );
}

/**
 * Deletes an unused ticket category while preserving sold categories and
 * preventing removal of the last active or usable category.
 */
export async function deleteTicketCategoryLifecycle(
  eventId: string,
  organizationId: string,
  categoryId: string,
  store: TicketCategoryLifecycleStore,
) {
  const event = await store.getOwnedEvent(eventId, organizationId);
  if (!event) return { ok: false as const, error: "Event not found" };

  const categories = await store.listCategories(event.id);
  const target = categories.find((category) => category.id === categoryId);
  if (!target) {
    return { ok: false as const, error: "Ticket category not found" };
  }

  const registrationCount = await store.countRegistrations(
    event.id,
    categoryId,
  );
  if (target.soldCount > 0 || registrationCount > 0) {
    return {
      ok: false as const,
      error:
        "Categories with existing registrations cannot be deleted. Archive this category instead.",
    };
  }

  if (target.isActive && !hasOtherActiveCategory(categories, categoryId)) {
    return {
      ok: false as const,
      error:
        "An event must keep at least one active ticket category. Add or restore another category first.",
    };
  }

  if (
    acceptsRegistrations(event.status) &&
    isUsableTicketCategory(target) &&
    !hasOtherUsableCategory(categories, categoryId)
  ) {
    return {
      ok: false as const,
      error:
        "Cannot delete the last usable ticket category while the event is open for registration.",
    };
  }

  const deleted = await store.deleteEmptyCategory(event.id, categoryId);
  if (!deleted) {
    return {
      ok: false as const,
      error:
        "Tickets were sold before deletion. Archive this category instead.",
    };
  }

  return {
    ok: true as const,
    data: { id: categoryId, eventSlug: event.slug },
  };
}

/**
 * Archives or reactivates a ticket category without removing historical
 * registration relationships.
 */
export async function setTicketCategoryActiveLifecycle(
  eventId: string,
  organizationId: string,
  categoryId: string,
  isActive: boolean,
  store: TicketCategoryLifecycleStore,
) {
  const event = await store.getOwnedEvent(eventId, organizationId);
  if (!event) return { ok: false as const, error: "Event not found" };

  const categories = await store.listCategories(event.id);
  const target = categories.find((category) => category.id === categoryId);
  if (!target) {
    return { ok: false as const, error: "Ticket category not found" };
  }

  if (
    !isActive &&
    target.isActive &&
    !hasOtherActiveCategory(categories, categoryId)
  ) {
    return {
      ok: false as const,
      error:
        "Cannot archive the final active ticket category. Add or restore another category first.",
    };
  }

  if (
    !isActive &&
    acceptsRegistrations(event.status) &&
    isUsableTicketCategory(target) &&
    !hasOtherUsableCategory(categories, categoryId)
  ) {
    return {
      ok: false as const,
      error:
        "Cannot archive the last usable ticket category while the event is open for registration.",
    };
  }

  if (isActive && !target.isActive) {
    const capacityCheck = validateTicketCapacityLimit({
      maxRegistrations: event.maxRegistrations,
      categories,
      categoryId,
      quantity: target.quantity,
      isActive: true,
    });
    if (!capacityCheck.ok) {
      return { ok: false as const, error: capacityCheck.error };
    }
  }

  const updated = await store.setCategoryActive(event.id, categoryId, isActive);
  if (!updated) {
    return { ok: false as const, error: "Ticket category not found" };
  }

  return {
    ok: true as const,
    data: { category: updated, eventSlug: event.slug },
  };
}
