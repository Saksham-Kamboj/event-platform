import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";

export type DashboardEventSummary = {
  id: string;
  name: string;
  date: string;
  category: string;
  status: string;
};

export type DashboardRegistrationSummary = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

export async function getOrganizationDashboardData() {
  const session = await auth();
  const organizationId = session?.user?.orgId;
  if (!organizationId) return null;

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
  const getPart = (type: string) => {
    const value = dateTimeParts.find((part) => part.type === type)?.value;
    if (!value) throw new Error(`Could not resolve ${type} from IST time.`);
    return value;
  };
  const today = new Date(
    `${getPart("year")}-${getPart("month")}-${getPart("day")}T00:00:00.000Z`,
  );
  const currentTime = `${getPart("hour")}:${getPart("minute")}`;

  const [eventIds, totalEvents, publishedEvents, upcomingEvents, pastEvents] =
    await Promise.all([
      EventModel.distinct("_id", { organizationId }),
      EventModel.countDocuments({ organizationId }),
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

  const [totalRegistrations, recentRegistrationRows] = await Promise.all([
    RegistrationModel.countDocuments({ eventId: { $in: eventIds } }),
    RegistrationModel.find({ eventId: { $in: eventIds } })
      .select("name email createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    greetingName: session.user?.name?.split(" ")[0] ?? "there",
    totalEvents,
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
    recentRegistrations: recentRegistrationRows.map((registration) => ({
      id: registration._id.toString(),
      name: registration.name,
      email: registration.email,
      createdAt: registration.createdAt.toISOString(),
    })),
  };
}
