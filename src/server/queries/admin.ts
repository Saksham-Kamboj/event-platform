import { Types } from "mongoose";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { OrganizationModel } from "@/models/organization";
import { RegistrationModel } from "@/models/registration";
import { adminEventsQuerySchema } from "@/lib/validations/admin";

const pageSize = 50;

async function hasAdminSession() {
  const session = await auth();
  return session?.user?.role === "ADMIN" && Boolean(session.user.orgId);
}

export async function getAdminPlatformSummary() {
  if (!(await hasAdminSession())) return null;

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

export async function getOrganizationsForAdmin() {
  if (!(await hasAdminSession())) return null;

  await connectDB();
  const organizations = await OrganizationModel.find({ role: "ORG" })
    .select("name email phone isActive createdAt")
    .sort({ createdAt: -1 })
    .lean();

  return organizations.map((organization) => ({
    id: organization._id.toString(),
    name: organization.name,
    email: organization.email,
    phone: organization.phone,
    isActive: organization.isActive,
    createdAt: organization.createdAt.toISOString(),
  }));
}

export async function getAdminEvents(input: unknown) {
  const parsed = adminEventsQuerySchema.safeParse(input);
  if (!parsed.success || !(await hasAdminSession())) return null;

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
      .select("name email")
      .lean(),
    RegistrationModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { eventId: { $in: eventIds } } },
      { $group: { _id: "$eventId", count: { $sum: 1 } } },
    ]),
  ]);
  const organizationById = new Map(
    organizations.map((organization) => [
      organization._id.toString(),
      { name: organization.name, email: organization.email },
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
