import { FormFieldModel } from "@/models/form-field";
import {
  defaultRegistrationFields,
  registrationFieldsSchema,
  type RegistrationField,
} from "@/lib/validations/registration-form";
import { getOwnedEvent } from "@/server/queries/events";

const defaultFieldKeys = new Set(
  defaultRegistrationFields.map((field) => field.key),
);

/** Returns the registration fields value or record to its caller. */
export async function getRegistrationFields(eventId: string) {
  const stored = await FormFieldModel.find({ eventId })
    .sort({ order: 1 })
    .lean();
  const storedFields = stored.map((field, index) => ({
    key: field.key,
    label: field.label,
    type: field.type,
    required: field.required ?? false,
    options: field.options ?? [],
    validation: field.validation ?? {},
    order: field.order ?? index,
  }));
  const storedByKey = new Map(storedFields.map((field) => [field.key, field]));
  const fields: RegistrationField[] = defaultRegistrationFields.map(
    (defaultField) => {
      const storedField = storedByKey.get(defaultField.key);
      return {
        ...defaultField,
        label: storedField?.label ?? defaultField.label,
        validation: {
          ...defaultField.validation,
          ...storedField?.validation,
        },
        order: storedField?.order ?? defaultField.order,
      };
    },
  );

  fields.push(
    ...storedFields.filter((field) => !defaultFieldKeys.has(field.key)),
  );
  fields.sort((left, right) => left.order - right.order);

  return registrationFieldsSchema.parse(fields);
}

/** Returns the owned registration form value or record to its caller. */
export async function getOwnedRegistrationForm(eventId: string) {
  const event = await getOwnedEvent(eventId);
  if (!event) return null;

  return {
    eventId: String(event._id),
    eventName: event.name,
    fields: await getRegistrationFields(String(event._id)),
  };
}
