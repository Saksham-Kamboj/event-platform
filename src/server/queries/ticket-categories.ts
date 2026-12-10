import { Types } from "mongoose";
import { TicketCategoryModel } from "@/models/ticket-category";
import { RegistrationModel } from "@/models/registration";
import { getOwnedEvent } from "@/server/queries/events";

/** Returns the owned ticket categories value or record to its caller. */
export async function getOwnedTicketCategories(eventId: string) {
  const event = await getOwnedEvent(eventId);
  if (!event) return null;

  const [categories, registrations, categoryCounts] = await Promise.all([
    TicketCategoryModel.find({ eventId: event._id }).sort({ order: 1 }).lean(),
    RegistrationModel.countDocuments({ eventId: event._id }),
    RegistrationModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { eventId: event._id } },
      { $group: { _id: "$ticketCategoryId", count: { $sum: 1 } } },
    ]),
  ]);

  const countByCategory = new Map(
    categoryCounts.map(({ _id, count }) => [_id.toString(), count]),
  );

  return {
    event: {
      id: String(event._id),
      name: event.name,
      status: event.status,
      maxRegistrations: event.maxRegistrations ?? null,
      registrationCount: Math.max(event.registrationCount ?? 0, registrations),
    },
    categories: categories.map((category, index) => {
      const registeredCount = countByCategory.get(String(category._id)) ?? 0;
      return {
        id: String(category._id),
        name: category.name,
        description: category.description ?? "",
        quantity: category.quantity,
        soldCount: Math.max(category.soldCount ?? 0, registeredCount),
        isActive: category.isActive !== false,
        order: category.order ?? index,
      };
    }),
  };
}
