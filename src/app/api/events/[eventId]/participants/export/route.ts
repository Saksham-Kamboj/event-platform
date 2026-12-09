import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getRegistrationFields } from "@/server/queries/registration-forms";

function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getAnswerRecord(answers: unknown) {
  if (
    typeof answers !== "object" ||
    answers === null ||
    Array.isArray(answers)
  ) {
    return new Map<string, unknown>();
  }
  return new Map<string, unknown>(Object.entries(answers));
}

function formatAnswer(value: unknown, isFileField: boolean) {
  if (isFileField) {
    if (
      typeof value === "string" ||
      (typeof value === "object" && value !== null && "kind" in value)
    ) {
      return "Uploaded file";
    }
    return "";
  }
  if (
    (typeof value === "string" && value.includes("res.cloudinary.com/")) ||
    (typeof value === "object" &&
      value !== null &&
      "kind" in value &&
      value.kind === "registration-file")
  ) {
    return "Uploaded file";
  }
  if (Array.isArray(value)) {
    return value
      .filter(
        (item) =>
          typeof item === "string" ||
          typeof item === "number" ||
          typeof item === "boolean",
      )
      .join("; ");
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }
  return "";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const session = await auth();
  const orgId = session?.user?.orgId;
  if (!orgId) return new Response("Unauthorized", { status: 401 });
  if (session.user.role !== "ORG")
    return new Response("Organization access is required", { status: 403 });
  const parsedEventId = eventIdSchema.safeParse((await params).eventId);
  if (!parsedEventId.success) {
    return new Response("Invalid event", { status: 400 });
  }
  await connectDB();
  const event = await EventModel.findOne({
    _id: parsedEventId.data,
    organizationId: orgId,
  }).lean();
  if (!event) return new Response("Not found", { status: 404 });

  const [registrations, categories, fields] = await Promise.all([
    RegistrationModel.find({ eventId: event._id })
      .sort({ createdAt: -1 })
      .lean(),
    TicketCategoryModel.find({ eventId: event._id }).select("name").lean(),
    getRegistrationFields(String(event._id)),
  ]);
  const categoryNames = new Map(
    categories.map((category) => [String(category._id), category.name]),
  );
  const answersByRegistration = new Map(
    registrations.map((registration) => [
      String(registration._id),
      getAnswerRecord(registration.answers),
    ]),
  );
  const answerKeys = Array.from(
    new Set([
      ...fields
        .filter((field) => !["name", "email", "phone"].includes(field.key))
        .map((field) => field.key),
      ...Array.from(answersByRegistration.values()).flatMap((answers) =>
        Array.from(answers.keys()).filter(
          (key) => !["name", "email", "phone"].includes(key),
        ),
      ),
    ]),
  );
  const answerLabels = new Map(fields.map((field) => [field.key, field.label]));
  const fileFieldKeys = new Set(
    fields.filter((field) => field.type === "file").map((field) => field.key),
  );
  const rows = [
    [
      "Name",
      "Email",
      "Phone",
      "Registration ID",
      "Ticket Category",
      "Registered At",
      ...answerKeys.map((key) => answerLabels.get(key) ?? key),
    ],
    ...registrations.map((registration) => {
      const answers = answersByRegistration.get(String(registration._id));
      return [
        registration.name,
        registration.email,
        registration.phone,
        registration.registrationCode,
        categoryNames.get(String(registration.ticketCategoryId)) ??
          "Unknown ticket",
        registration.createdAt.toISOString(),
        ...answerKeys.map((key) =>
          formatAnswer(answers?.get(key), fileFieldKeys.has(key)),
        ),
      ];
    }),
  ];
  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-participants.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
