import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { getOrganizationAccess } from "@/server/authz";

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
