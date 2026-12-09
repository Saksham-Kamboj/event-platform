"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { eventIdSchema } from "@/lib/validations/event";
import { ticketCategoryInputSchema } from "@/lib/validations/ticket-category";
import { EventModel } from "@/models/event";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getOrganizationAccess } from "@/server/authz";

function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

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

  const categories = await TicketCategoryModel.find({
    eventId: parsedEventId.data,
  })
    .select("_id name order soldCount")
    .lean();
  const existing = parsedCategoryId
    ? categories.find((category) => String(category._id) === parsedCategoryId)
    : undefined;
  if (parsedCategoryId && !existing) {
    return { ok: false as const, error: "Ticket category not found" };
  }

  const normalizedName = parsedInput.data.name.toLowerCase();
  if (
    categories.some(
      (category) =>
        String(category._id) !== parsedCategoryId &&
        category.name.toLowerCase() === normalizedName,
    )
  ) {
    return {
      ok: false as const,
      error: "A ticket category with this name already exists",
    };
  }

  if (existing && parsedInput.data.quantity < existing.soldCount) {
    return {
      ok: false as const,
      error: `Quantity cannot be lower than ${existing.soldCount} tickets already sold`,
    };
  }

  try {
    const category = existing
      ? await TicketCategoryModel.findOneAndUpdate(
          {
            _id: parsedCategoryId,
            eventId: parsedEventId.data,
            $expr: {
              $lte: [{ $ifNull: ["$soldCount", 0] }, parsedInput.data.quantity],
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

    revalidatePath(
      routes.dashboard.events.section(parsedEventId.data, "tickets"),
    );
    revalidatePath(
      routes.dashboard.events.section(parsedEventId.data, "overview"),
    );
    revalidatePath(routes.public.event(event.slug));
    return {
      ok: true as const,
      data: {
        id: String(category._id),
        name: category.name,
        description: category.description ?? "",
        quantity: category.quantity,
        soldCount: category.soldCount,
        order: category.order,
      },
    };
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return {
        ok: false as const,
        error: "A ticket category with this name already exists",
      };
    }
    throw error;
  }
}
