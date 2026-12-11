import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCacheLifeConfig } from "@/lib/env";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { getOrganizationAccess } from "@/server/authz";
import { cacheTags } from "@/server/cache-tags";

/** Caches event sidebar options for one organization. */
async function getCachedOrganizationEventOptions(organizationId: string) {
  "use cache";
  cacheLife(getCacheLifeConfig());
  cacheTag(cacheTags.orgEvents(organizationId));

  await connectDB();
  const events = await EventModel.find({
    organizationId,
  })
    .select("name")
    .sort({ createdAt: -1 })
    .lean();

  return events.map((event) => ({
    id: event._id.toString(),
    name: event.name,
  }));
}

/** Caches organization event metadata separately from live registration counts. */
async function getCachedOrganizationEventsList(organizationId: string) {
  "use cache";
  cacheLife(getCacheLifeConfig());
  cacheTag(cacheTags.orgEvents(organizationId));

  await connectDB();
  const events = await EventModel.find({
    organizationId,
  })
    .select("name date category status")
    .sort({ createdAt: -1 })
    .lean();

  return events.map((event) => ({
    id: event._id.toString(),
    name: event.name,
    date: event.date.toISOString(),
    category: event.category,
    status: event.status,
  }));
}

/** Returns event options visible to the current organization. */
export const getOrganizationEventOptions = cache(async () => {
  const access = await getOrganizationAccess();
  if (!access) return null;

  return getCachedOrganizationEventOptions(access.organizationId);
});

/** Returns the organization events value or record to its caller. */
export async function getOrganizationEvents() {
  const access = await getOrganizationAccess();
  if (!access) return null;

  const events = await getCachedOrganizationEventsList(access.organizationId);
  if (!events.length) return [];

  await connectDB();
  const eventIds = events.map((event) => new Types.ObjectId(event.id));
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
    ...event,
    registrationCount: registrationCountByEvent.get(event.id) ?? 0,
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
