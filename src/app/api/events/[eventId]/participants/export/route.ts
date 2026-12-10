import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { formatDateTime } from "@/lib/utils";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import { TicketCategoryModel } from "@/models/ticket-category";
import { getRegistrationFields } from "@/server/queries/registration-forms";
import { buildExportAnswerColumns } from "@/server/services/registration-form-history";

/** Converts or formats csv for its consumer. */
function escapeCsv(value: string | number | boolean | null | undefined) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Returns the answer record value or record to its caller. */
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

/** Converts or formats answer for its consumer. */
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

/** Handles the HTTP GET request in export. */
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
  const registrationRows = registrations.map((registration) => ({
    id: String(registration._id),
    snapshots: registration.formFieldSnapshots,
    answers: getAnswerRecord(registration.answers),
  }));
  const registrationRowById = new Map(
    registrationRows.map((row) => [row.id, row]),
  );
  const { columns, getCellForRegistration } = buildExportAnswerColumns({
    currentFields: fields,
    registrations: registrationRows,
  });
  const rows = [
    [
      "Name",
      "Email",
      "Phone",
      "Registration ID",
      "Ticket Category",
      "Registered At",
      ...columns.map((column) => column.label),
    ],
    ...registrations.map((registration) => {
      const rowData = registrationRowById.get(String(registration._id))!;
      return [
        registration.name,
        registration.email,
        registration.phone,
        registration.registrationCode,
        categoryNames.get(String(registration.ticketCategoryId)) ??
          "Unknown ticket",
        formatDateTime(registration.createdAt),
        ...columns.map((column) => {
          const cell = getCellForRegistration(rowData, column);
          return formatAnswer(cell.value, cell.isFileField);
        }),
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
