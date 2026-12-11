import { cacheLife, cacheTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { getCacheLifeConfig } from "@/lib/env";
import { EventModel } from "@/models/event";
import { OrganizationModel } from "@/models/organization";
import { cacheTags } from "@/server/cache-tags";

/** Returns the published events value or record to its caller. */
export async function getPublishedEvents() {
  "use cache";
  cacheLife(getCacheLifeConfig());
  cacheTag(cacheTags.publishedEvents);

  await connectDB();
  const events = await EventModel.find({ status: "PUBLISHED" })
    .select(
      "name slug description category date startTime mode venue bannerUrl organizationId",
    )
    .sort({ date: 1, createdAt: -1 })
    .lean();

  if (!events.length) return [];

  const organizations = await OrganizationModel.find({
    _id: { $in: events.map((event) => event.organizationId) },
  })
    .select("name email logoUrl")
    .lean();
  const organizationsById = new Map(
    organizations.map((organization) => [
      organization._id.toString(),
      organization,
    ]),
  );

  return events.map((event) => {
    const organization = organizationsById.get(event.organizationId.toString());
    return {
      id: event._id.toString(),
      name: event.name,
      slug: event.slug,
      description: event.description,
      category: event.category,
      date: event.date.toISOString(),
      startTime: event.startTime,
      mode: event.mode,
      venue: event.venue ?? "",
      bannerUrl: event.bannerUrl ?? "",
      organization: {
        name: organization?.name ?? "Event organizer",
        email: organization?.email ?? "",
        logoUrl: organization?.logoUrl ?? null,
      },
    };
  });
}
