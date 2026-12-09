import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";

export async function getOwnedEvent(eventId: string) {
  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) return null;

  const session = await auth();
  const orgId = session?.user?.orgId;
  if (!orgId) return null;
  await connectDB();
  return EventModel.findOne({
    _id: parsedEventId.data,
    organizationId: orgId,
  }).lean();
}
