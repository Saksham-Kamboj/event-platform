import { cacheLife, cacheTag } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCacheLifeConfig } from "@/lib/env";
import { EventModel } from "@/models/event";
import { OrganizationModel } from "@/models/organization";
import { RegistrationModel } from "@/models/registration";
import { adminEventsQuerySchema } from "@/lib/validations/admin";
import { getAdminAccess } from "@/server/authz";
import { cacheTags } from "@/server/cache-tags";
import {
  buildThirtyDayRegistrationSeries,
  getLastThirtyDaysStart,
} from "@/server/queries/registration-trend";

const pageSize = 50;

/** Caches aggregate platform-wide totals and 30-day trends for administrators. */
async function getCachedAdminPlatformSummary() {
  "use cache";
  cacheLife(getCacheLifeConfig());
  cacheTag(cacheTags.adminSummary);

  await connectDB();
  const rangeStart = getLastThirtyDaysStart();
  const [
    totalOrganizations,
    activeOrganizations,
    newOrganizationsLast30Days,
    totalEvents,
    newEventsLast30Days,
    eventStatusGroups,
    totalRegistrations,
    dailyRegistrations,
  ] = await Promise.all([
    OrganizationModel.countDocuments({ role: "ORG" }),
    OrganizationModel.countDocuments({ role: "ORG", isActive: true }),
    OrganizationModel.countDocuments({
      role: "ORG",
      createdAt: { $gte: rangeStart },
    }),
    EventModel.countDocuments({}),
    EventModel.countDocuments({ createdAt: { $gte: rangeStart } }),
    EventModel.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    RegistrationModel.countDocuments({}),
    RegistrationModel.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: rangeStart } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "+05:30",
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const statusCountMap = new Map(
    eventStatusGroups.map(({ _id, count }) => [_id, count]),
  );
  const eventStatusCounts = {
    draft: statusCountMap.get("DRAFT") ?? 0,
    published: statusCountMap.get("PUBLISHED") ?? 0,
    closed: statusCountMap.get("CLOSED") ?? 0,
    cancelled: statusCountMap.get("CANCELLED") ?? 0,
  };
  const registrationTrend = buildThirtyDayRegistrationSeries(
    rangeStart,
    dailyRegistrations,
  );
  const registrationsLast30Days = registrationTrend.reduce(
    (sum, entry) => sum + entry.registrations,
    0,
  );

  return {
    totalOrganizations,
    activeOrganizations,
    inactiveOrganizations: Math.max(
      0,
      totalOrganizations - activeOrganizations,
    ),
    newOrganizationsLast30Days,
    totalEvents,
    publishedEvents: eventStatusCounts.published,
    newEventsLast30Days,
    eventStatusCounts,
    totalRegistrations,
    registrationsLast30Days,
    registrationTrend,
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
