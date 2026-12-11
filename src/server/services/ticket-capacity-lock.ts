import { randomUUID } from "node:crypto";
import { EventModel } from "@/models/event";

const lockLeaseMs = 10_000;
const retryDelayMs = 25;
const maxAttempts = 20;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tryAcquireEventCapacityLock<T>(
  eventId: string,
  organizationId: string,
  lockId: string,
  work: () => Promise<T>,
  attempt: number,
): Promise<
  { ok: true; value: T } | { ok: false; reason: "NOT_FOUND" | "BUSY" }
> {
  if (attempt >= maxAttempts) {
    return { ok: false, reason: "BUSY" };
  }

  const now = new Date();
  const leaseUntil = new Date(now.getTime() + lockLeaseMs);
  const acquired = await EventModel.findOneAndUpdate(
    {
      _id: eventId,
      organizationId,
      $or: [
        { ticketCapacityLockUntil: { $exists: false } },
        { ticketCapacityLockUntil: null },
        { ticketCapacityLockUntil: { $lt: now } },
      ],
    },
    {
      $set: {
        ticketCapacityLockUntil: leaseUntil,
        ticketCapacityLockId: lockId,
      },
    },
    { returnDocument: "after" },
  )
    .select("_id")
    .lean();

  if (acquired) {
    try {
      return { ok: true, value: await work() };
    } finally {
      await EventModel.updateOne(
        { _id: eventId, ticketCapacityLockId: lockId },
        { $unset: { ticketCapacityLockUntil: 1, ticketCapacityLockId: 1 } },
      ).catch(() => {
        console.error("Failed to release event capacity lock");
      });
    }
  }

  const exists = await EventModel.exists({ _id: eventId, organizationId });
  if (!exists) {
    return { ok: false, reason: "NOT_FOUND" };
  }

  await sleep(retryDelayMs);
  return tryAcquireEventCapacityLock(
    eventId,
    organizationId,
    lockId,
    work,
    attempt + 1,
  );
}

/**
 * Serializes capacity-affecting mutations per owned event using an atomic
 * lease on the Event document so concurrent requests cannot oversubscribe
 * remaining event-wide capacity.
 */
export function withEventCapacityLock<T>(
  eventId: string,
  organizationId: string,
  work: () => Promise<T>,
): Promise<
  { ok: true; value: T } | { ok: false; reason: "NOT_FOUND" | "BUSY" }
> {
  return tryAcquireEventCapacityLock(
    eventId,
    organizationId,
    randomUUID(),
    work,
    0,
  );
}
