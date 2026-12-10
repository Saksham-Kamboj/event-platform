import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Combines conditional class names and resolves conflicting Tailwind classes. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Converts a display name into a URL-safe lowercase slug. */
export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Converts or formats date for its consumer. */
export function formatDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).formatToParts(date);

  /** Returns the requested calendar component in the configured time zone. */
  const getPart = (type: "day" | "month" | "year") =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${getPart("day")}-${getPart("month")}-${getPart("year")}`;
}

/** Converts or formats time for its consumer. */
export function formatTime(value: string | Date) {
  if (typeof value === "string") {
    const amPmMatch = /^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/i.exec(
      value.trim(),
    );
    if (amPmMatch) {
      return `${amPmMatch[1].padStart(2, "0")}:${amPmMatch[2]} ${amPmMatch[3].toUpperCase()}`;
    }

    const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
    if (match) {
      const hours24 = Number(match[1]);
      const minutes = match[2];
      const period = hours24 >= 12 ? "PM" : "AM";
      const hours12 = hours24 % 12 || 12;
      return `${String(hours12).padStart(2, "0")}:${minutes} ${period}`;
    }
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return typeof value === "string" ? value : "";
  }

  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

/** Converts or formats date time for its consumer. */
export function formatDateTime(value: string | Date) {
  const datePart = formatDate(value);
  const timePart = formatTime(value);
  return datePart && timePart ? `${datePart} ${timePart}` : "";
}

/** Checks whether the supplied year, month, and day form a real calendar date. */
function isValidYearMonthDay(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Parses `dd-mm-yyyy` or `dd-mm-yy` (or canonical `YYYY-MM-DD`) into canonical `YYYY-MM-DD`.
 */
export function parseDisplayDateToIso(value: string): string | null {
  const trimmed = value.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return isValidYearMonthDay(year, month, day) ? trimmed : null;
  }

  const displayMatch = /^(\d{2})-(\d{2})-(\d{4}|\d{2})$/.exec(trimmed);
  if (!displayMatch) return null;
  const day = Number(displayMatch[1]);
  const month = Number(displayMatch[2]);
  const year =
    displayMatch[3].length === 4
      ? Number(displayMatch[3])
      : 2000 + Number(displayMatch[3]);
  if (!isValidYearMonthDay(year, month, day)) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Parses 12-hour `hh:mm AM/PM` (or 24-hour `HH:mm`) into 24-hour `HH:mm`.
 */
export function parseDisplayTimeTo24Hour(value: string): string | null {
  const trimmed = value.trim();
  const time24Match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(trimmed);
  if (time24Match) return trimmed;

  const amPmMatch = /^(0[1-9]|1[0-2]):([0-5]\d)\s+(AM|PM)$/i.exec(trimmed);
  if (!amPmMatch) return null;

  const hours12 = Number(amPmMatch[1]);
  const minutes = amPmMatch[2];
  const period = amPmMatch[3].toUpperCase();
  let hours24 = hours12;
  if (period === "AM" && hours12 === 12) hours24 = 0;
  else if (period === "PM" && hours12 !== 12) hours24 += 12;
  return `${String(hours24).padStart(2, "0")}:${minutes}`;
}

/**
 * Parses `dd-mm-yyyy hh:mm AM/PM` or `dd-mm-yy hh:mm AM/PM` (or `YYYY-MM-DDTHH:mm`) into `YYYY-MM-DDTHH:mm`.
 */
export function parseDisplayDateTimeToIso(value: string): string | null {
  const trimmed = value.trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/.exec(
    trimmed,
  );
  if (isoMatch) {
    return parseDisplayDateToIso(isoMatch[1]) ? trimmed : null;
  }

  const displayMatch =
    /^(\d{2}-\d{2}-(?:\d{4}|\d{2}))\s+((?:0[1-9]|1[0-2]):[0-5]\d\s+(?:AM|PM))$/i.exec(
      trimmed,
    );
  if (!displayMatch) return null;

  const isoDate = parseDisplayDateToIso(displayMatch[1]);
  const time24 = parseDisplayTimeTo24Hour(displayMatch[2]);
  return isoDate && time24 ? `${isoDate}T${time24}` : null;
}
