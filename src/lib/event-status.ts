export const eventStatuses = [
  "DRAFT",
  "PUBLISHED",
  "CLOSED",
  "CANCELLED",
] as const;

export type EventStatus = (typeof eventStatuses)[number];

export const publicEventStatuses = ["PUBLISHED", "CLOSED"] as const;

export function isPublicEventStatus(status: EventStatus) {
  return publicEventStatuses.includes(
    status as (typeof publicEventStatuses)[number],
  );
}

export function acceptsRegistrations(status: EventStatus) {
  return status === "PUBLISHED";
}
