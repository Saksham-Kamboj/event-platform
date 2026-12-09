"use server";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { eventIdSchema } from "@/lib/validations/event";
import {
  defaultRegistrationFields,
  registrationFieldsSchema,
} from "@/lib/validations/registration-form";
import { EventModel } from "@/models/event";
import { FormFieldModel } from "@/models/form-field";
import { revalidatePath } from "next/cache";

export async function saveRegistrationForm(eventId: unknown, input: unknown) {
  const session = await auth();
  const organizationId = session?.user?.orgId;
  if (!organizationId) return { ok: false as const, error: "Please sign in" };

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
      !field ||
      field.type !== requiredField.type ||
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

  revalidatePath(`/dashboard/events/${parsedEventId.data}/form`);
  revalidatePath(`/event/${event.slug}`);
  return { ok: true as const };
}
