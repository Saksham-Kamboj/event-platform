import mongoose from "mongoose";
import type { Page } from "@playwright/test";
import { loadTestEnv } from "./env";

const env = loadTestEnv();

/** Short visual pause so recordings remain natural and easy to follow at 1x speed. */
export async function visualPause(page: Page, ms: number) {
  if (ms <= 0) return;
  await page.waitForTimeout(ms);
}

/** Provides semantic normal-speed visual checkpoints for the E2E demo recording. */
export const demoPauses = {
  afterNavigation: (page: Page) => visualPause(page, env.demoPageDelay),
  afterClick: (page: Page) => visualPause(page, env.demoActionDelay),
  afterFormFill: (page: Page) =>
    visualPause(page, Math.min(350, env.demoActionDelay)),
  afterFormSubmit: (page: Page) => visualPause(page, env.demoPageDelay),
  afterSuccess: (page: Page) => visualPause(page, env.demoSuccessDelay),
  beforeNextModule: (page: Page) => visualPause(page, env.demoPageDelay),
};

/** Returns a future date formatted as dd-mm-yyyy in Asia/Kolkata. */
export function getFutureIstDateString(daysAhead: number) {
  const target = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(target);
  const day = parts.find((p) => p.type === "day")?.value ?? "15";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const year = parts.find((p) => p.type === "year")?.value ?? "2028";
  return `${day}-${month}-${year}`;
}

/**
 * Safely cleans up ONLY local test records created with the current run's prefix.
 * Never runs against staging or production environments.
 */
export async function cleanupLocalTestRecords(options: {
  eventNamePrefixes?: string[];
  orgEmailPrefixes?: string[];
}) {
  if (env.testEnv !== "local" || !env.cleanupMongoUri) return;

  const eventPrefixes = (options.eventNamePrefixes ?? []).filter(Boolean);
  const orgPrefixes = (options.orgEmailPrefixes ?? []).filter(Boolean);
  if (!eventPrefixes.length && !orgPrefixes.length) return;

  const connection = await mongoose
    .createConnection(env.cleanupMongoUri, { serverSelectionTimeoutMS: 5000 })
    .asPromise();

  try {
    const db = connection.db;
    if (!db) return;

    if (eventPrefixes.length) {
      const eventRegex = new RegExp(
        `^(${eventPrefixes.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
      );
      const events = await db
        .collection("events")
        .find({ name: eventRegex }, { projection: { _id: 1 } })
        .toArray();
      const eventIds = events.map((e) => e._id);
      if (eventIds.length) {
        await Promise.all([
          db
            .collection("registrations")
            .deleteMany({ eventId: { $in: eventIds } }),
          db
            .collection("ticketcategories")
            .deleteMany({ eventId: { $in: eventIds } }),
          db
            .collection("formfields")
            .deleteMany({ eventId: { $in: eventIds } }),
          db
            .collection("landingpages")
            .deleteMany({ eventId: { $in: eventIds } }),
          db.collection("events").deleteMany({ _id: { $in: eventIds } }),
        ]);
      }
    }

    if (orgPrefixes.length) {
      const orgRegex = new RegExp(
        `^(${orgPrefixes.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
        "i",
      );
      await db.collection("organizations").deleteMany({ email: orgRegex });
    }
  } finally {
    await connection.close();
  }
}
