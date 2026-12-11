import { cacheLife, cacheTag } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { OrganizationModel } from "@/models/organization";
import { RegistrationModel } from "@/models/registration";
import { adminEventsQuerySchema } from "@/lib/validations/admin";
import { getAdminAccess } from "@/server/authz";
import { cacheTags } from "@/server/cache-tags";

const pageSize = 50;

/** Caches aggregate platform-wide totals for authorized administrators. */
async function getCachedAdminPlatformSummary() {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.adminSummary);

  await connectDB();
  const [
    totalOrganizations,
    activeOrganizations,
    totalEvents,
    publishedEvents,
    totalRegistrations,
  ] = await Promise.all([
    OrganizationModel.countDocuments({ role: "ORG" }),
    OrganizationModel.countDocuments({ role: "ORG", isActive: true }),
    EventModel.countDocuments({}),
    EventModel.countDocuments({ status: "PUBLISHED" }),
    RegistrationModel.countDocuments({}),
  ]);

  return {
    totalOrganizations,
    activeOrganizations,
    totalEvents,
    publishedEvents,
    totalRegistrations,
  };
}

/** Returns the admin platform summary value or record to its caller. */
export async function getAdminPlatformSummary() {
  if (!(await getAdminAccess())) return null;

  return getCachedAdminPlatformSummary();
}

/** Returns the organizations for admin value or record to its caller. */
export async function getOrganizationsForAdmin(input: unknown = {}) {
  const parsed = adminEventsQuerySchema.safeParse(input);
  if (!parsed.success || !(await getAdminAccess())) return null;

  await connectDB();
  const total = await OrganizationModel.countDocuments({ role: "ORG" });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(parsed.data.page, pageCount);
  const organizations = await OrganizationModel.find({ role: "ORG" })
    .select("name email phone logoUrl isActive createdAt")
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .lean();

  return {
    organizations: organizations.map((organization) => ({
      id: organization._id.toString(),
      name: organization.name,
      email: organization.email,
      logoUrl: organization.logoUrl ?? null,
      phone: organization.phone,
      isActive: organization.isActive,
      createdAt: organization.createdAt.toISOString(),
    })),
    total,
    page,
    pageCount,
  };
}

/** Returns the admin events value or record to its caller. */
export async function getAdminEvents(input: unknown) {
  const parsed = adminEventsQuerySchema.safeParse(input);
  if (!parsed.success || !(await getAdminAccess())) return null;

  await connectDB();
  const total = await EventModel.countDocuments({});
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(parsed.data.page, pageCount);
  const events = await EventModel.find({})
    .select("name slug category status date organizationId")
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .lean();
  const organizationIds = events.map((event) => event.organizationId);
  const eventIds = events.map((event) => event._id);
  const [organizations, registrationCounts] = await Promise.all([
    OrganizationModel.find({ _id: { $in: organizationIds } })
      .select("name email logoUrl")
      .lean(),
    RegistrationModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { eventId: { $in: eventIds } } },
      { $group: { _id: "$eventId", count: { $sum: 1 } } },
    ]),
  ]);
  const organizationById = new Map(
    organizations.map((organization) => [
      organization._id.toString(),
      {
        name: organization.name,
        email: organization.email,
        logoUrl: organization.logoUrl ?? null,
      },
    ]),
  );
  const registrationCountByEvent = new Map(
    registrationCounts.map(({ _id, count }) => [_id.toString(), count]),
  );

  return {
    events: events.map((event) => ({
      id: event._id.toString(),
      name: event.name,
      slug: event.slug,
      category: event.category,
      status: event.status,
      date: event.date.toISOString(),
      organization:
        organizationById.get(event.organizationId.toString()) ?? null,
      registrationCount:
        registrationCountByEvent.get(event._id.toString()) ?? 0,
    })),
    total,
    page,
    pageCount,
  };
}
