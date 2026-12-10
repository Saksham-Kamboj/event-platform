import { z } from "zod";
import {
  parseDisplayDateTimeToIso,
  parseDisplayDateToIso,
  parseDisplayTimeTo24Hour,
} from "@/lib/utils";

export const eventIdSchema = z
  .string()
  .regex(/^[\da-f]{24}$/i, "Invalid event");

function getCurrentIstIsoDate(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

const dateSchema = z.string().transform((value, context) => {
  const normalized = parseDisplayDateToIso(value);
  if (!normalized) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid event date (dd-mm-yy)",
    });
    return z.NEVER;
  }
  return normalized;
});

const timeSchema = z.string().transform((value, context) => {
  const normalized = parseDisplayTimeTo24Hour(value);
  if (!normalized) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid time (hh:mm AM/PM)",
    });
    return z.NEVER;
  }
  return normalized;
});

const localDateTimeSchema = z.string().transform((value, context) => {
  const normalized = parseDisplayDateTimeToIso(value);
  if (!normalized) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid date and time (dd-mm-yy hh:mm AM/PM)",
    });
    return z.NEVER;
  }
  return normalized;
});

const optionalLocalDateTime = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  localDateTimeSchema.optional(),
);

const optionalEmail = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.email().optional(),
);

const optionalText = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().optional(),
);

const optionalWebUrl = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z
    .url({ error: "Enter a valid URL" })
    .refine((value) => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS URL")
    .optional(),
);

const galleryImageUrl = z
  .url({ error: "Enter a valid image URL" })
  .refine((value) => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS URL");

export const eventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Enter an event name (at least 3 characters)")
      .max(120, "Event name must be 120 characters or fewer"),
    description: z
      .string()
      .trim()
      .min(10, "Enter a description (at least 10 characters)"),
    category: z.string().trim().min(2, "Choose an event category"),
    date: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    mode: z.enum(["ONLINE", "OFFLINE"]),
    venue: optionalText,
    meetingLink: optionalWebUrl,
    organizerName: optionalText,
    contactEmail: optionalEmail,
    contactPhone: optionalText,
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
    const todayIst = getCurrentIstIsoDate();
    if (event.date < todayIst) {
      context.addIssue({
        code: "custom",
        message: "Event date must be in the future",
        path: ["date"],
      });
    } else if (
      event.date === todayIst &&
      new Date(`${event.date}T${event.startTime}:00+05:30`).getTime() <=
        Date.now()
    ) {
      context.addIssue({
        code: "custom",
        message: "Event start time must be in the future",
        path: ["startTime"],
      });
    }

    if (event.endTime <= event.startTime) {
      context.addIssue({
        code: "custom",
        message: "End time must be after start time",
        path: ["endTime"],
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
