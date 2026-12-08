import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const session = await auth();
  const orgId = session?.user?.orgId;
  if (!orgId) return new Response("Unauthorized", { status: 401 });
  const { eventId } = await params;
  await connectDB();
  const event = await EventModel.findOne({
    _id: eventId,
    organizationId: orgId,
  }).lean();
  if (!event) return new Response("Not found", { status: 404 });
  const registrations = await RegistrationModel.find({ eventId })
    .sort({ createdAt: -1 })
    .lean();
  const rows = [
    ["Name", "Email", "Phone", "Registration ID", "Registered At"],
    ...registrations.map((p) => [
      p.name,
      p.email,
      p.phone,
      p.registrationCode,
      p.createdAt.toISOString(),
    ]),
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
