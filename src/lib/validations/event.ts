import { z } from "zod";

export const eventIdSchema = z
  .string()
  .regex(/^[\da-f]{24}$/i, "Invalid event");

function isValidCalendarDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid event date")
  .refine(isValidCalendarDate, "Enter a valid event date");

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time");

const localDateTimeSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/,
    "Enter a valid date and time",
  )
  .refine(
    (value) => isValidCalendarDate(value.slice(0, 10)),
    "Enter a valid date and time",
  );

const optionalLocalDateTime = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  localDateTimeSchema.optional(),
);

const optionalText = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().optional(),
);

const optionalWebUrl = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z
    .string()
    .url("Enter a valid URL")
    .refine((value) => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS URL")
    .optional(),
);

const galleryImageUrl = z
  .string()
  .url("Enter a valid image URL")
  .refine((value) => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS URL");

export const eventSchema = z
  .object({
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10),
    category: z.string().trim().min(2),
    date: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    mode: z.enum(["ONLINE", "OFFLINE"]),
    venue: optionalText,
    meetingLink: optionalWebUrl,
    organizerName: z.string().trim().min(2),
    contactEmail: z.email(),
    contactPhone: z.string().trim().min(7),
    bannerUrl: optionalWebUrl,
    logoUrl: optionalWebUrl,
    galleryImages: z.array(galleryImageUrl).max(8).default([]),
    promotionalVideoUrl: optionalWebUrl,
    registrationStart: optionalLocalDateTime,
    registrationEnd: optionalLocalDateTime,
    maxRegistrations: z.preprocess(
      (value) =>
        value === "" || value === undefined ? undefined : Number(value),
      z.number().int().positive().optional(),
    ),
  })
  .superRefine((event, context) => {
    if (event.endTime <= event.startTime) {
      context.addIssue({
        code: "custom",
        message: "End time must be after start time",
        path: ["endTime"],
      });
    }

    if (event.mode === "OFFLINE" && !event.venue) {
      context.addIssue({
        code: "custom",
        message: "Enter the event venue",
        path: ["venue"],
      });
    }

    if (event.mode === "ONLINE" && !event.meetingLink) {
      context.addIssue({
        code: "custom",
        message: "Enter the online meeting link",
        path: ["meetingLink"],
      });
    }

    const eventStartsAt = `${event.date}T${event.startTime}`;
    if (event.registrationStart && event.registrationStart >= eventStartsAt) {
      context.addIssue({
        code: "custom",
        message: "Registration must open before the event starts",
        path: ["registrationStart"],
      });
    }

    if (event.registrationEnd && event.registrationEnd > eventStartsAt) {
      context.addIssue({
        code: "custom",
        message: "Registration must close before the event starts",
        path: ["registrationEnd"],
      });
    }

    if (
      event.registrationStart &&
      event.registrationEnd &&
      event.registrationStart >= event.registrationEnd
    ) {
      context.addIssue({
        code: "custom",
        message: "Registration end must be after registration start",
        path: ["registrationEnd"],
      });
    }
  });
