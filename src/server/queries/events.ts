import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";

export async function getOwnedEvent(eventId: string) {
  const session = await auth();
  const orgId = session?.user?.orgId;
  if (!orgId) return null;
  await connectDB();
  return EventModel.findOne({ _id: eventId, organizationId: orgId }).lean();
}
