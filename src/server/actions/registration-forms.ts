"use server";

import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { eventIdSchema } from "@/lib/validations/event";
import {
  defaultRegistrationFields,
  registrationFieldsSchema,
} from "@/lib/validations/registration-form";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { getOrganizationAccess } from "@/server/authz";
import {
  beginEventSetupChange,
  finishEventSetupChange,
} from "@/server/services/event-review";
import { revalidatePath } from "next/cache";

/** Validates and saves the registration form data. */
export async function saveRegistrationForm(eventId: unknown, input: unknown) {
  const access = await getOrganizationAccess();
  if (!access)
    return { ok: false as const, error: "Organization access is required" };
  const organizationId = access.organizationId;

  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { ok: false as const, error: "Invalid event" };
  }

  const parsedFields = registrationFieldsSchema.safeParse(input);
  if (!parsedFields.success) {
    return {
      ok: false as const,
      error: parsedFields.error.issues[0]?.message ?? "Invalid form fields",
    };
  }

  for (const requiredField of defaultRegistrationFields) {
    const field = parsedFields.data.find(
      (candidate) => candidate.key === requiredField.key,
    );
    if (
      field?.type !== requiredField.type ||
      !field.required ||
      (field.key === "name" && (field.validation.minLength ?? 0) < 2)
    ) {
      return {
        ok: false as const,
        error:
          "Name, email and phone must stay required, and name must allow at least two characters",
      };
    }
  }

  await connectDB();
  const event = await EventModel.findOne({
    _id: parsedEventId.data,
    organizationId,
  })
    .select("slug")
    .lean();
  if (!event) return { ok: false as const, error: "Event not found" };

  const fields = parsedFields.data.map((field, order) => ({
    ...field,
    order,
  }));
  if (!(await beginEventSetupChange(parsedEventId.data, organizationId))) {
    return { ok: false as const, error: "Event not found" };
  }
  try {
    await FormFieldModel.bulkWrite(
      fields.map((field) => ({
        updateOne: {
          filter: { eventId: parsedEventId.data, key: field.key },
          update: { $set: { ...field, eventId: parsedEventId.data } },
          upsert: true,
        },
      })),
      { ordered: true },
    );
    await FormFieldModel.deleteMany({
      eventId: parsedEventId.data,
      key: { $nin: fields.map((field) => field.key) },
    });
  } finally {
    await finishEventSetupChange(parsedEventId.data, organizationId);
  }

  revalidatePath(routes.dashboard.events.section(parsedEventId.data, "form"));
  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "builder"),
  );
  revalidatePath(routes.dashboard.events.section(parsedEventId.data, "review"));
  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "settings"),
  );
  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "participants"),
  );
  revalidatePath(routes.public.event(event.slug));
  return { ok: true as const };
}
