export const eventStatuses = [
  "DRAFT",
  "PUBLISHED",
  "CLOSED",
  "CANCELLED",
] as const;

export type EventStatus = (typeof eventStatuses)[number];

export const publicEventStatuses = ["PUBLISHED", "CLOSED"] as const;

/** Checks whether the event status makes the event visible to the public. */
export function isPublicEventStatus(status: EventStatus) {
  return publicEventStatuses.includes(
    status as (typeof publicEventStatuses)[number],
  );
}

/** Checks whether the event status currently allows new registrations. */
export function acceptsRegistrations(status: EventStatus) {
  return status === "PUBLISHED";
}
