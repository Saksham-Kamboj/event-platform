import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatDate,
  formatDateTime,
  formatTime,
  parseDisplayDateTimeToIso,
  parseDisplayDateToIso,
  parseDisplayTimeTo24Hour,
} from "@/lib/utils";
import { eventSchema } from "@/lib/validations/event";

test("formatDate formats dates as dd-mm-yyyy in Asia/Kolkata", () => {
  assert.equal(formatDate("2027-02-06T00:00:00.000Z"), "06-02-2027");
  assert.equal(formatDate(new Date("2026-12-09T18:45:00.000Z")), "10-12-2026");
  assert.equal(formatDate("invalid-date"), "");
});

test("formatTime converts 24-hour HH:mm strings and timestamps to 12-hour AM/PM", () => {
  assert.equal(formatTime("00:00"), "12:00 AM");
  assert.equal(formatTime("09:05"), "09:05 AM");
  assert.equal(formatTime("10:00"), "10:00 AM");
  assert.equal(formatTime("12:00"), "12:00 PM");
  assert.equal(formatTime("14:30"), "02:30 PM");
  assert.equal(formatTime("23:59"), "11:59 PM");
  assert.equal(formatTime("2026-12-09T18:30:00.000Z"), "12:00 AM");
  assert.equal(
    formatDateTime("2026-12-09T03:30:00.000Z"),
    "09-12-2026 09:00 AM",
  );
});

test("parseDisplay helpers validate and normalize dd-mm-yy and 12-hour AM/PM", () => {
  assert.equal(parseDisplayDateToIso("06-02-27"), "2027-02-06");
  assert.equal(parseDisplayDateToIso("2027-02-06"), "2027-02-06");
  assert.equal(parseDisplayDateToIso("31-02-27"), null);

  assert.equal(parseDisplayTimeTo24Hour("12:00 AM"), "00:00");
  assert.equal(parseDisplayTimeTo24Hour("12:00 PM"), "12:00");
  assert.equal(parseDisplayTimeTo24Hour("02:30 PM"), "14:30");
  assert.equal(parseDisplayTimeTo24Hour("14:30"), "14:30");
  assert.equal(parseDisplayTimeTo24Hour("13:00 PM"), null);

  assert.equal(
    parseDisplayDateTimeToIso("09-12-26 09:00 AM"),
    "2026-12-09T09:00",
  );
  assert.equal(
    parseDisplayDateTimeToIso("31-12-26 11:59 PM"),
    "2026-12-31T23:59",
  );
  assert.equal(parseDisplayDateTimeToIso("incomplete"), null);
});

test("eventSchema validates dd-mm-yy and 12-hour AM/PM and normalizes for storage", () => {
  const parsed = eventSchema.safeParse({
    name: "Gatherly Tech Summit",
    description: "Annual builder conference",
    category: "Technology",
    date: "06-02-27",
    startTime: "09:00 AM",
    endTime: "05:30 PM",
    mode: "OFFLINE",
    venue: "Bengaluru",
    organizerName: "Gatherly",
    contactEmail: "team@gatherly.test",
    contactPhone: "+91 9876543210",
    registrationStart: "09-12-26 09:00 AM",
    registrationEnd: "31-12-26 11:59 PM",
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.date, "2027-02-06");
    assert.equal(parsed.data.startTime, "09:00");
    assert.equal(parsed.data.endTime, "17:30");
    assert.equal(parsed.data.registrationStart, "2026-12-09T09:00");
    assert.equal(parsed.data.registrationEnd, "2026-12-31T23:59");
  }
});

test("eventSchema rejects past event dates", () => {
  const parsed = eventSchema.safeParse({
    name: "Past Event",
    description: "An event scheduled in the past",
    category: "Technology",
    date: "10-10-2026",
    startTime: "10:10 AM",
    endTime: "10:10 PM",
    mode: "OFFLINE",
    venue: "Bengaluru",
  });

  assert.equal(parsed.success, false);
  if (!parsed.success) {
    assert.equal(
      parsed.error.issues.some(
        (issue) =>
          issue.path[0] === "date" &&
          issue.message === "Event date must be in the future",
      ),
      true,
    );
  }
});
