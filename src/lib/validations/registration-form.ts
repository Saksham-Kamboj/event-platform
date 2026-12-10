import { z } from "zod";

export const registrationFieldTypes = [
  "text",
  "textarea",
  "email",
  "phone",
  "number",
  "select",
  "radio",
  "checkbox",
  "date",
  "file",
] as const;

export type RegistrationFieldType = (typeof registrationFieldTypes)[number];

export const registrationFileMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const maxRegistrationFileSize = 5 * 1024 * 1024;
export const maxRegistrationUploadSize = maxRegistrationFileSize;
const registrationFileMimeTypeSet = new Set<string>(registrationFileMimeTypes);

const validationRulesSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  minLength: z.int().min(0).max(5000).optional(),
  maxLength: z.int().min(1).max(5000).optional(),
});

export const registrationFieldSchema = z
  .object({
    key: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/i),
    label: z.string().trim().min(1, "Enter a field label").max(100),
    type: z.enum(registrationFieldTypes),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(100)).max(20).default([]),
    validation: validationRulesSchema.default({}),
    order: z.number().int().min(0).max(30),
  })
  .superRefine((field, context) => {
    const usesOptions = ["select", "radio", "checkbox"].includes(field.type);
    if (usesOptions && field.options.length === 0) {
      context.addIssue({
        code: "custom",
        message: "Add at least one option",
        path: ["options"],
      });
    }

    if (new Set(field.options).size !== field.options.length) {
      context.addIssue({
        code: "custom",
        message: "Options must be unique",
        path: ["options"],
      });
    }

    const { min, max, minLength, maxLength } = field.validation;
    if (min !== undefined && max !== undefined && min > max) {
      context.addIssue({
        code: "custom",
        message: "Minimum must not exceed maximum",
        path: ["validation", "max"],
      });
    }
    if (
      minLength !== undefined &&
      maxLength !== undefined &&
      minLength > maxLength
    ) {
      context.addIssue({
        code: "custom",
        message: "Minimum length must not exceed maximum length",
        path: ["validation", "maxLength"],
      });
    }
    if (field.type !== "number" && (min !== undefined || max !== undefined)) {
      context.addIssue({
        code: "custom",
        message: "Minimum and maximum values apply to number fields",
        path: ["validation"],
      });
    }
    if (
      !["text", "textarea", "email", "phone"].includes(field.type) &&
      (minLength !== undefined || maxLength !== undefined)
    ) {
      context.addIssue({
        code: "custom",
        message: "Length limits apply to text fields",
        path: ["validation"],
      });
    }
  });

export const registrationFieldsSchema = z
  .array(registrationFieldSchema)
  .min(3, "The default attendee fields cannot be removed")
  .max(30, "A form can have up to 30 fields")
  .superRefine((fields, context) => {
    const keys = new Set<string>();
    fields.forEach((field, index) => {
      if (field.key === "ticketCategoryId") {
        context.addIssue({
          code: "custom",
          message: "This field key is reserved",
          path: [index, "key"],
        });
      }
      if (field.key === "name" && (field.validation.minLength ?? 0) < 2) {
        context.addIssue({
          code: "custom",
          message: "Name must allow at least two characters",
          path: [index, "validation", "minLength"],
        });
      }
      if (keys.has(field.key)) {
        context.addIssue({
          code: "custom",
          message: "Field keys must be unique",
          path: [index, "key"],
        });
      }
      keys.add(field.key);
    });
  });

export type RegistrationField = z.infer<typeof registrationFieldSchema>;

export const defaultRegistrationFields: RegistrationField[] = [
  {
    key: "name",
    label: "Full name",
    type: "text",
    required: true,
    options: [],
    validation: { minLength: 2, maxLength: 120 },
    order: 0,
  },
  {
    key: "email",
    label: "Email address",
    type: "email",
    required: true,
    options: [],
    validation: {},
    order: 1,
  },
  {
    key: "phone",
    label: "Phone number",
    type: "phone",
    required: true,
    options: [],
    validation: { minLength: 7, maxLength: 24 },
    order: 2,
  },
];

/** Checks whether a registration value is empty after normalizing its type. */
function isBlank(value: unknown) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "") ||
    (typeof File !== "undefined" && value instanceof File && value.size === 0)
  );
}

/** Checks whether a submitted value is a browser File object. */
export function isRegistrationFile(value: unknown): value is File {
  return typeof File !== "undefined" && value instanceof File;
}

const registrationFileSchema = z
  .custom<File>(isRegistrationFile, "Choose a file")
  .refine((file) => file.size > 0, "Choose a file")
  .refine(
    (file) => file.size <= maxRegistrationFileSize,
    "File must be 5 MB or smaller",
  )
  .refine(
    (file) => registrationFileMimeTypeSet.has(file.type),
    "Use a PDF, JPG, PNG or WebP file",
  );

/** Makes a field schema accept the same optional values used by the form. */
function optionalFieldValue(schema: z.ZodType) {
  return z.preprocess(
    (value) => (isBlank(value) ? undefined : value),
    schema.optional(),
  );
}

/** Builds the validation schema appropriate for a registration field type. */
function getFieldValueSchema(field: RegistrationField): z.ZodType {
  const { min, max, minLength, maxLength } = field.validation;
  let schema: z.ZodType;

  switch (field.type) {
    case "text":
    case "textarea":
      schema = z
        .string({ error: "This field is required" })
        .trim()
        .refine(
          (value) => !field.required || value.length > 0,
          "This field is required",
        )
        .refine(
          (value) =>
            value.length >= (minLength ?? (field.required ? 1 : 0)) &&
            (maxLength === undefined || value.length <= maxLength),
          "Text does not meet the length requirements",
        );
      break;
    case "email":
      schema = z
        .string({ error: "Enter an email address" })
        .trim()
        .min(1, "Enter an email address")
        .pipe(z.email({ error: "Enter a valid email address" }))
        .refine(
          (value) =>
            (minLength === undefined || value.length >= minLength) &&
            (maxLength === undefined || value.length <= maxLength),
          "Email does not meet the length requirements",
        );
      break;
    case "phone":
      schema = z
        .string({ error: "Enter a phone number" })
        .trim()
        .min(1, "Enter a phone number")
        .regex(/^\+?\d[\d\s()-]{6,23}$/, "Enter a valid phone number")
        .refine(
          (value) =>
            (minLength === undefined || value.length >= minLength) &&
            (maxLength === undefined || value.length <= maxLength),
          "Phone does not meet the length requirements",
        );
      break;
    case "number": {
      let numberSchema = z
        .number({ error: "Enter a number" })
        .refine(Number.isFinite, "Enter a valid number");
      if (min !== undefined) {
        numberSchema = numberSchema.min(
          min,
          `Enter a number of at least ${min}`,
        );
      }
      if (max !== undefined) {
        numberSchema = numberSchema.max(
          max,
          `Enter a number no greater than ${max}`,
        );
      }
      schema = z.preprocess((value) => {
        if (isBlank(value)) return undefined;
        return typeof value === "string" ? Number(value.trim()) : value;
      }, numberSchema);
      break;
    }
    case "select":
    case "radio":
      schema = z
        .string({ error: "Choose an option" })
        .min(1, "Choose an option")
        .refine(
          (value) => field.options.includes(value),
          "Choose one of the listed options",
        );
      break;
    case "checkbox":
      schema = z
        .array(z.string())
        .min(field.required ? 1 : 0, "Choose at least one option")
        .refine(
          (values) => values.every((value) => field.options.includes(value)),
          "Choose only listed options",
        );
      if (!field.required) {
        return z.preprocess(
          (value) =>
            Array.isArray(value) && value.length === 0 ? undefined : value,
          schema.optional(),
        );
      }
      return schema;
    case "date":
      schema = z
        .string({ error: "Choose a date" })
        .trim()
        .min(1, "Choose a date")
        .pipe(z.iso.date({ error: "Enter a valid date" }));
      break;
    case "file":
      schema = registrationFileSchema;
      break;
  }

  return field.required ? schema : optionalFieldValue(schema);
}

/** Creates the registration schema record or value required by this feature. */
export function createRegistrationSchema(fields: RegistrationField[]) {
  const shape: Record<string, z.ZodType> = {
    ticketCategoryId: z
      .string({ error: "Choose a ticket" })
      .regex(/^[\da-f]{24}$/i, "Choose a ticket"),
  };
  for (const field of fields) {
    shape[field.key] = getFieldValueSchema(field);
  }
  return z.object(shape);
}

/** Returns the registration form values value or record to its caller. */
export function getRegistrationFormValues(
  formData: FormData,
  fields: RegistrationField[],
) {
  const values: Record<string, unknown> = {
    ticketCategoryId: formData.get("ticketCategoryId"),
  };

  for (const field of fields) {
    values[field.key] =
      field.type === "checkbox"
        ? formData
            .getAll(field.key)
            .filter((value): value is string => typeof value === "string")
        : formData.get(field.key);
  }

  return values;
}
