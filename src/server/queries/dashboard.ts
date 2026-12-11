import { cacheLife, cacheTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { getCacheLifeConfig } from "@/lib/env";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getOrganizationAccess } from "@/server/authz";
import { cacheTags } from "@/server/cache-tags";

export type DashboardEventSummary = {
  id: string;
  name: string;
  date: string;
  category: string;
  status: string;
};

export type DashboardRegistrationSummary = {
  id: string;
  eventId: string;
  eventName: string;
  name: string;
  email: string;
  ticketCategory: string;
  registrationCode: string;
  createdAt: string;
};

/** Caches organization-scoped dashboard counts and event summaries without private registration PII. */
async function getCachedOrganizationDashboardSummary(organizationId: string) {
  "use cache";
  cacheLife(getCacheLifeConfig());
  cacheTag(cacheTags.orgDashboard(organizationId));

  await connectDB();

  const dateTimeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  /** Returns the part value or record to its caller. */
  const getPart = (type: string) => {
    const value = dateTimeParts.find((part) => part.type === type)?.value;
    if (!value) throw new Error(`Could not resolve ${type} from IST time.`);
    return value;
  };
  const today = new Date(
    `${getPart("year")}-${getPart("month")}-${getPart("day")}T00:00:00.000Z`,
  );
  const currentTime = `${getPart("hour")}:${getPart("minute")}`;

  const [eventIds, publishedEvents, upcomingEvents, pastEvents] =
    await Promise.all([
      EventModel.distinct("_id", { organizationId }),
      EventModel.countDocuments({ organizationId, status: "PUBLISHED" }),
      EventModel.find({
        organizationId,
        $or: [
          { date: { $gt: today } },
          { date: today, endTime: { $gt: currentTime } },
        ],
      })
        .select("name date category status")
        .sort({ date: 1, startTime: 1 })
        .limit(6)
        .lean(),
      EventModel.find({
        organizationId,
        $or: [
          { date: { $lt: today } },
          { date: today, endTime: { $lte: currentTime } },
        ],
      })
        .select("name date category status")
        .sort({ date: -1, endTime: -1 })
        .limit(6)
        .lean(),
    ]);

  const totalRegistrations =
    eventIds.length === 0
      ? 0
      : await RegistrationModel.countDocuments({ eventId: { $in: eventIds } });

  return {
    eventIds: eventIds.map(String),
    totalEvents: eventIds.length,
    publishedEvents,
    totalRegistrations,
    upcomingEvents: upcomingEvents.map((event) => ({
      id: event._id.toString(),
      name: event.name,
      date: event.date.toISOString(),
      category: event.category,
      status: event.status,
    })),
    pastEvents: pastEvents.map((event) => ({
      id: event._id.toString(),
      name: event.name,
      date: event.date.toISOString(),
      category: event.category,
      status: event.status,
    })),
  };
}

/** Builds the dashboard summary for the current organization. */
export async function getOrganizationDashboardData() {
  const access = await getOrganizationAccess();
  if (!access) return null;
  const organizationId = access.organizationId;

  const summary = await getCachedOrganizationDashboardSummary(organizationId);

  // Connection is already warm from the cached summary path; reuse it for PII rows.
  await connectDB();

  const recentRegistrationRows =
    summary.eventIds.length === 0
      ? []
      : await RegistrationModel.find({ eventId: { $in: summary.eventIds } })
          .select(
            "eventId ticketCategoryId name email registrationCode createdAt",
          )
          .sort({ createdAt: -1 })
          .limit(5)
          .lean();

  const recentEventIds = Array.from(
    new Set(recentRegistrationRows.map((row) => String(row.eventId))),
  );
  const recentTicketIds = Array.from(
    new Set(recentRegistrationRows.map((row) => String(row.ticketCategoryId))),
  );
  const [recentEvents, recentTickets] =
    recentRegistrationRows.length === 0
      ? [[], []]
      : await Promise.all([
          EventModel.find({ _id: { $in: recentEventIds } })
            .select("name")
            .lean(),
          TicketCategoryModel.find({ _id: { $in: recentTicketIds } })
            .select("name")
            .lean(),
        ]);
  const eventNameById = new Map(
    recentEvents.map((event) => [String(event._id), event.name]),
  );
  const ticketNameById = new Map(
    recentTickets.map((ticket) => [String(ticket._id), ticket.name]),
  );

  return {
    greetingName: access.name?.split(" ")[0] ?? "there",
    totalEvents: summary.totalEvents,
    publishedEvents: summary.publishedEvents,
    totalRegistrations: summary.totalRegistrations,
    upcomingEvents: summary.upcomingEvents,
    pastEvents: summary.pastEvents,
    recentRegistrations: recentRegistrationRows.map((registration) => ({
      id: registration._id.toString(),
      eventId: String(registration.eventId),
      eventName: eventNameById.get(String(registration.eventId)) ?? "Event",
      name: registration.name,
      email: registration.email,
      ticketCategory:
        ticketNameById.get(String(registration.ticketCategoryId)) ??
        "Unknown ticket",
      registrationCode: registration.registrationCode,
      createdAt: registration.createdAt.toISOString(),
    })),
  };
}
