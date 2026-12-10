import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import { EventModel } from "@/models/event";
import { RegistrationModel } from "@/models/registration";
import {
  isRegistrationFileReference,
  createRegistrationFileDownloadUrl,
} from "@/server/uploads/registration-files";
import { z } from "zod";

const fieldKeySchema = z.string().regex(/^[a-z][a-z0-9_]{0,63}$/i);

/** Builds a safe attachment filename from the stored upload name. */
function attachmentName(value: string) {
  return (
    value
      .replace(/[^\x20-\x7e]/g, "_")
      .replace(/["\\]/g, "_")
      .slice(0, 255) || "registration-file"
  );
}

/** Handles the HTTP GET request in [fieldKey]. */
export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      eventId: string;
      registrationId: string;
      fieldKey: string;
    }>;
  },
) {
  const session = await auth();
  const user = session?.user;
  if (!user?.orgId) return new Response("Unauthorized", { status: 401 });
  if (user.role !== "ORG" && user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const parsed = z
    .object({
      eventId: eventIdSchema,
      registrationId: eventIdSchema,
      fieldKey: fieldKeySchema,
    })
    .safeParse(await params);
  if (!parsed.success) return new Response("Invalid file", { status: 400 });

  await connectDB();
  const eventFilter =
    user.role === "ORG"
      ? {
          _id: parsed.data.eventId,
          organizationId: user.orgId,
        }
      : { _id: parsed.data.eventId };
  const event = await EventModel.findOne(eventFilter).select("_id").lean();
  if (!event) return new Response("Not found", { status: 404 });

  const registration = await RegistrationModel.findOne({
    _id: parsed.data.registrationId,
    eventId: event._id,
  })
    .select("answers")
    .lean();
  if (
    !registration ||
    typeof registration.answers !== "object" ||
    !registration.answers
  ) {
    return new Response("Not found", { status: 404 });
  }

  const file = (registration.answers as Record<string, unknown>)[
    parsed.data.fieldKey
  ];
  if (!isRegistrationFileReference(file, String(event._id))) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const url = createRegistrationFileDownloadUrl(file);
    const upstream = await fetch(url, { cache: "no-store" });
    if (!upstream.ok || !upstream.body) {
      return new Response("File unavailable", { status: 502 });
    }
    return new Response(upstream.body, {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Disposition": `attachment; filename="${attachmentName(file.originalFilename)}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return new Response("File unavailable", { status: 502 });
  }
}
