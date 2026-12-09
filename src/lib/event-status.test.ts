import assert from "node:assert/strict";
import test from "node:test";
import {
  acceptsRegistrations,
  eventStatuses,
  isPublicEventStatus,
} from "@/lib/event-status";

test("event status visibility and registration matrix is explicit", () => {
  const expected = {
    DRAFT: { visible: false, registrations: false },
    PUBLISHED: { visible: true, registrations: true },
    CLOSED: { visible: true, registrations: false },
    CANCELLED: { visible: false, registrations: false },
  } as const;

  for (const status of eventStatuses) {
    assert.equal(isPublicEventStatus(status), expected[status].visible);
    assert.equal(acceptsRegistrations(status), expected[status].registrations);
  }
});
