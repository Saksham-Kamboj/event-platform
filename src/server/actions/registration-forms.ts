"use server";

import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { eventIdSchema } from "@/lib/validations/event";
import {
  defaultRegistrationFields,
  registrationFieldsSchema,
} from "@/lib/validations/registration-form";
import { collectFieldErrors } from "@/lib/validations/errors";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { getOrganizationAccess } from "@/server/authz";
import {
  beginEventSetupChange,
  finishEventSetupChange,
} from "@/server/services/event-review";
import { revalidateEventSetupProgress } from "@/server/services/event-setup-progress-cache";
import { revalidatePath, updateTag } from "next/cache";
import { cacheTags } from "@/server/cache-tags";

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
      fieldErrors: collectFieldErrors(parsedFields.error.issues, {
        fullPath: true,
        fallbackKey: "form",
      }),
    };
  }

  for (const requiredField of defaultRegistrationFields) {
    const fieldIndex = parsedFields.data.findIndex(
      (candidate) => candidate.key === requiredField.key,
    );
    const field = fieldIndex >= 0 ? parsedFields.data[fieldIndex] : undefined;
    if (
      field?.type !== requiredField.type ||
      !field.required ||
      (field.key === "name" && (field.validation.minLength ?? 0) < 2)
    ) {
      const message =
        "Name, email and phone must stay required, and name must allow at least two characters";
      return {
        ok: false as const,
        error: message,
        fieldErrors:
          fieldIndex >= 0
            ? { [`${fieldIndex}.label`]: message }
            : { form: message },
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
  let saved = false;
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
    saved = true;
  } finally {
    await finishEventSetupChange(
      parsedEventId.data,
      organizationId,
      saved ? "form" : undefined,
    );
  }

  revalidateEventSetupProgress(parsedEventId.data);
  updateTag(cacheTags.publicEventLanding(event.slug));
  revalidatePath(
    routes.dashboard.events.section(parsedEventId.data, "participants"),
  );
  revalidatePath(routes.public.event(event.slug));
  return { ok: true as const };
}
