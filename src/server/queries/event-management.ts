import { cacheLife, cacheTag } from "next/cache";
import { Types, type QueryFilter } from "mongoose";
import QRCode from "qrcode";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import {
  participantFiltersSchema,
  type ParticipantFilters,
} from "@/lib/validations/participants";
import { routes } from "@/lib/routes";
import { RegistrationModel, type Registration } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { cacheTags } from "@/server/cache-tags";
import { getOwnedEvent } from "@/server/queries/events";
import { getRegistrationFields } from "@/server/queries/registration-forms";
import { resolveParticipantAnswerFields } from "@/server/services/registration-form-history";
import { isRegistrationFileReference } from "@/server/uploads/registration-files";

const pageSize = 50;
const istOffsetMilliseconds = 330 * 60 * 1000;

/** Escapes regular-expression metacharacters before using participant search text. */
function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

/** Calculates midnight IST at the beginning of the 30-day dashboard chart range. */
function getLastThirtyDaysStart() {
  const todayInIst = new Date(Date.now() + istOffsetMilliseconds)
    .toISOString()
    .slice(0, 10);
  const todayStart = new Date(`${todayInIst}T00:00:00.000+05:30`);
  return new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);
}

/** Caches per-event overview totals, ticket breakdown, and 30-day chart data. */
async function getCachedEventOverviewMetrics(
  eventId: string,
  eventRegistrationCount: number,
  maxRegistrations: number | null,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.eventOverview(eventId));

  await connectDB();
  const objectId = new Types.ObjectId(eventId);
  const rangeStart = getLastThirtyDaysStart();
  const [registrationCount, categories, categoryCounts, dailyCounts] =
    await Promise.all([
      RegistrationModel.countDocuments({ eventId: objectId }),
      TicketCategoryModel.find({ eventId: objectId })
        .sort({ order: 1 })
        .lean(),
      RegistrationModel.aggregate<{
        _id: Types.ObjectId;
        count: number;
      }>([
        { $match: { eventId: objectId } },
        { $group: { _id: "$ticketCategoryId", count: { $sum: 1 } } },
      ]),
      RegistrationModel.aggregate<{ _id: string; count: number }>([
        { $match: { eventId: objectId, createdAt: { $gte: rangeStart } } },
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

  const countByCategory = new Map(
    categoryCounts.map(({ _id, count }) => [_id.toString(), count]),
  );
  const dailyCountByDate = new Map(
    dailyCounts.map(({ _id, count }) => [_id, count]),
  );
  const firstDate = new Date(
    `${new Date(rangeStart.getTime() + istOffsetMilliseconds).toISOString().slice(0, 10)}T00:00:00.000Z`,
  );
  const chartData = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(firstDate);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, registrations: dailyCountByDate.get(key) ?? 0 };
  });

  const tickets = categories.map((category, index) => {
    const registrations = countByCategory.get(String(category._id)) ?? 0;
    const soldCount = Math.max(category.soldCount ?? 0, registrations);
    return {
      id: String(category._id),
      name: category.name,
      quantity: category.quantity,
      registrations,
      remaining: Math.max(0, category.quantity - soldCount),
      isActive: category.isActive !== false,
      order: category.order ?? index,
    };
  });
  const effectiveRegistrationCount = Math.max(
    eventRegistrationCount,
    registrationCount,
  );

  return {
    registrationCount: effectiveRegistrationCount,
    remaining:
      maxRegistrations === null
        ? null
        : Math.max(0, maxRegistrations - effectiveRegistrationCount),
    tickets,
    chartData,
  };
}

/** Loads event totals, ticket availability, and daily registration chart data. */
export async function getEventManagementOverview(eventId: string) {
  const event = await getOwnedEvent(eventId);
  if (!event) return null;

  const metrics = await getCachedEventOverviewMetrics(
    String(event._id),
    event.registrationCount ?? 0,
    event.maxRegistrations ?? null,
  );

  return {
    event: {
      id: String(event._id),
      name: event.name,
      slug: event.slug,
      status: event.status,
      date: event.date.toISOString(),
      startTime: event.startTime,
      maxRegistrations: event.maxRegistrations ?? null,
      registrationCount: metrics.registrationCount,
      remaining: metrics.remaining,
    },
    tickets: metrics.tickets,
    chartData: metrics.chartData,
  };
}

type ParticipantFilter = QueryFilter<Registration>;

/** Encodes a registration code as the QR image displayed in participant records. */
async function createRegistrationQrDataUrl(registrationCode: string) {
  return QRCode.toDataURL(registrationCode, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 200,
  });
}

/** Builds the MongoDB query from the validated participant search filters. */
function buildRegistrationFilter(
  eventId: Types.ObjectId,
  filters: ParticipantFilters,
): ParticipantFilter {
  const query: ParticipantFilter = { eventId };

  if (filters.q) {
    const search = new RegExp(escapeRegex(filters.q), "i");
    query.$or = [
      { name: search },
      { email: search },
      { phone: search },
      { registrationCode: search },
    ];
  }
  if (filters.ticket) {
    query.ticketCategoryId = new Types.ObjectId(filters.ticket);
  }
  if (filters.from || filters.to) {
    query.createdAt = {};
    if (filters.from) {
      query.createdAt.$gte = new Date(`${filters.from}T00:00:00.000+05:30`);
    }
    if (filters.to) {
      query.createdAt.$lte = new Date(`${filters.to}T23:59:59.999+05:30`);
    }
  }

  return query;
}

/** Returns one page of an event's participants and their ticket/QR details. */
export async function getEventParticipants(eventId: string, input: unknown) {
  const parsedEventId = eventIdSchema.safeParse(eventId);
  const parsedFilters = participantFiltersSchema.safeParse(input);
  if (!parsedEventId.success || !parsedFilters.success) return null;

  const event = await getOwnedEvent(parsedEventId.data);
  if (!event) return null;

  const filters = parsedFilters.data;
  const query = buildRegistrationFilter(event._id, filters);
  const [total, categories] = await Promise.all([
    RegistrationModel.countDocuments(query),
    TicketCategoryModel.find({ eventId: event._id })
      .select("name")
      .sort({ order: 1 })
      .lean(),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(filters.page, pageCount);
  const registrations = await RegistrationModel.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .select("name email phone registrationCode ticketCategoryId createdAt")
    .lean();
  const categoryNames = new Map(
    categories.map((category) => [String(category._id), category.name]),
  );
  const qrCodes = await Promise.all(
    registrations.map((registration) =>
      createRegistrationQrDataUrl(registration.registrationCode),
    ),
  );

  return {
    event: {
      id: String(event._id),
      name: event.name,
      date: event.date.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      location:
        event.mode === "ONLINE"
          ? event.meetingLink || "Online event"
          : event.venue || "Venue TBA",
    },
    filters: { ...filters, page },
    categories: categories.map((category) => ({
      id: String(category._id),
      name: category.name,
    })),
    participants: registrations.map((registration, index) => ({
      id: String(registration._id),
      name: registration.name,
      email: registration.email,
      phone: registration.phone,
      registrationCode: registration.registrationCode,
      qrCode: qrCodes[index] ?? "",
      ticketCategory:
        categoryNames.get(String(registration.ticketCategoryId)) ??
        "Unknown ticket",
      createdAt: registration.createdAt.toISOString(),
    })),
    total,
    page,
    pageCount,
    pageSize,
  };
}

const answerRecordSchema = z.record(z.string(), z.unknown());
const answerValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.union([z.string(), z.number(), z.boolean()])),
]);

/** Recognizes older Cloudinary registration links that still need private migration. */
function isLegacyRegistrationFileUrl(value: unknown, eventId: string) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.hostname === "res.cloudinary.com" &&
      url.pathname.includes(`/gatherly/events/${eventId}/registrations/`)
    );
  } catch {
    return false;
  }
}

/** Loads one participant record with its event, ticket, QR code, and form answers. */
export async function getEventParticipantDetails(
  eventId: string,
  registrationId: string,
) {
  const parsedEventId = eventIdSchema.safeParse(eventId);
  const parsedRegistrationId = eventIdSchema.safeParse(registrationId);
  if (!parsedEventId.success || !parsedRegistrationId.success) return null;

  const event = await getOwnedEvent(parsedEventId.data);
  if (!event) return null;

  const registration = await RegistrationModel.findOne({
    _id: parsedRegistrationId.data,
    eventId: event._id,
  }).lean();
  if (!registration) return null;

  const [ticket, fields, qrCode] = await Promise.all([
    TicketCategoryModel.findOne({
      _id: registration.ticketCategoryId,
      eventId: event._id,
    })
      .select("name")
      .lean(),
    getRegistrationFields(String(event._id)),
    createRegistrationQrDataUrl(registration.registrationCode),
  ]);
  const parsedAnswers = answerRecordSchema.safeParse(registration.answers);
  const answers = parsedAnswers.success ? parsedAnswers.data : {};
  const answerFields = resolveParticipantAnswerFields({
    snapshots: registration.formFieldSnapshots,
    currentFields: fields,
    answers,
  });

  return {
    event: {
      id: String(event._id),
      name: event.name,
      date: event.date.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      location:
        event.mode === "ONLINE"
          ? event.meetingLink || "Online event"
          : event.venue || "Venue TBA",
    },
    participant: {
      id: String(registration._id),
      name: registration.name,
      email: registration.email,
      phone: registration.phone,
      registrationCode: registration.registrationCode,
      qrCode,
      ticketCategory: ticket?.name ?? "Unknown ticket",
      confirmationEmailStatus:
        registration.confirmationEmailStatus ?? "PENDING",
      createdAt: registration.createdAt.toISOString(),
    },
    answers: answerFields.map((field) =>
      formatParticipantAnswer(
        field,
        answers,
        String(event._id),
        String(registration._id),
      ),
    ),
  };
}

/** Formats one historical answer and protects uploaded-file references in participant details. */
function formatParticipantAnswer(
  field: { key: string; label: string },
  answers: Record<string, unknown>,
  eventId: string,
  registrationId: string,
) {
  const answer = answers[field.key];
  const parsedValue = answerValueSchema.safeParse(answer);
  const value = parsedValue.success ? parsedValue.data : undefined;
  const fileUploaded = isRegistrationFileReference(answer, eventId);
  const legacyFile = isLegacyRegistrationFileUrl(answer, eventId);
  let displayValue: string | number = "Not provided";
  if (Array.isArray(value)) displayValue = value.join(", ");
  else if (typeof value === "boolean") displayValue = value ? "Yes" : "No";
  else if (typeof value === "string" || typeof value === "number") {
    displayValue = value;
  }

  let displayAnswer = String(displayValue);
  if (fileUploaded) displayAnswer = "Uploaded file";
  else if (legacyFile) displayAnswer = "Private migration required";

  return {
    key: field.key,
    label: field.label,
    value: displayAnswer,
    fileUrl: fileUploaded
      ? routes.api.participantFile(eventId, registrationId, field.key)
      : null,
  };
}
