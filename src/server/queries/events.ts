import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { getOrganizationAccess } from "@/server/authz";

export async function getOrganizationEventOptions() {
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
}

export async function getOrganizationEvents() {
  const access = await getOrganizationAccess();
  if (!access) return null;

  await connectDB();
  const events = await EventModel.find({
    organizationId: access.organizationId,
  })
    .select("name date category status registrationCount")
    .sort({ createdAt: -1 })
    .lean();

  return events.map((event) => ({
    id: event._id.toString(),
    name: event.name,
    date: event.date.toISOString(),
    category: event.category,
    status: event.status,
    registrationCount: event.registrationCount,
  }));
}

export async function getOwnedEvent(eventId: string) {
  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) return null;

  const access = await getOrganizationAccess();
  if (!access) return null;
  await connectDB();
  return EventModel.findOne({
    _id: parsedEventId.data,
    organizationId: access.organizationId,
  }).lean();
}
