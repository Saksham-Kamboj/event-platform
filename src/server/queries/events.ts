import { cache } from "react";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { getOrganizationAccess } from "@/server/authz";

/** Returns event options visible to the current organization. */
export const getOrganizationEventOptions = cache(async () => {
  const access = await getOrganizationAccess();
  if (!access) return null;

  await connectDB();
  const events = await EventModel.find({
    organizationId: access.organizationId,
  })
    .select("name")
    .sort({ createdAt: -1 })
    .lean();

  return events.map((event) => ({
    id: event._id.toString(),
    name: event.name,
  }));
});

/** Returns the organization events value or record to its caller. */
export async function getOrganizationEvents() {
  const access = await getOrganizationAccess();
  if (!access) return null;

  await connectDB();
  const events = await EventModel.find({
    organizationId: access.organizationId,
  })
    .select("name date category status")
    .sort({ createdAt: -1 })
    .lean();

  const eventIds = events.map((event) => event._id);
  const registrationCounts = await RegistrationModel.aggregate<{
    _id: Types.ObjectId;
    count: number;
  }>([
    { $match: { eventId: { $in: eventIds } } },
    { $group: { _id: "$eventId", count: { $sum: 1 } } },
  ]);
  const registrationCountByEvent = new Map(
    registrationCounts.map(({ _id, count }) => [_id.toString(), count]),
  );

  return events.map((event) => ({
    id: event._id.toString(),
    name: event.name,
    date: event.date.toISOString(),
    category: event.category,
    status: event.status,
    registrationCount: registrationCountByEvent.get(event._id.toString()) ?? 0,
  }));
}

/** Returns an event only when it belongs to the current organization. */
export const getOwnedEvent = cache(async (eventId: string) => {
  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) return null;

  const access = await getOrganizationAccess();
  if (!access) return null;
  await connectDB();
  return EventModel.findOne({
    _id: parsedEventId.data,
    organizationId: access.organizationId,
  }).lean();
});
