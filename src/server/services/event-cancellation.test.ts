import assert from "node:assert/strict";
import { before, mock, test } from "node:test";

const mockBaseUrl = "https://example.test";

const state: {
  registrations: { name: string; email: string; registrationCode: string }[];
  sentTo: {
    email: string;
    eventDate: string;
    startTime: string;
    ticketUrl?: string;
  }[];
  failEmails: Set<string>;
} = {
  registrations: [],
  sentTo: [],
  failEmails: new Set(),
};

mock.module("@/lib/env", {
  exports: {
    getServerEnv: () => ({ AUTH_URL: mockBaseUrl }),
  },
});

mock.module("@/models/registration", {
  exports: {
    RegistrationModel: {
      find: () => ({
        select: () => ({
          lean: async () => state.registrations,
        }),
      }),
    },
  },
});

mock.module("@/lib/email", {
  exports: {
    sendEventCancellationEmail: async (input: {
      email: string;
      eventDate: string;
      startTime: string;
      ticketUrl?: string;
    }) => {
      if (state.failEmails.has(input.email)) {
        return { status: "FAILED" as const, error: "SMTP failed" };
      }
      state.sentTo.push(input);
      return { status: "SENT" as const };
    },
  },
});

let cancellation: typeof import("@/server/services/event-cancellation");

before(async () => {
  cancellation = await import("@/server/services/event-cancellation");
});

test("notifyEventCancellation emails every attendee and isolates individual delivery failures", async () => {
  state.registrations = [
    { name: "Asha", email: "asha@example.test", registrationCode: "GTH-1" },
    { name: "Vikram", email: "vikram@example.test", registrationCode: "GTH-2" },
    { name: "Neha", email: "neha@example.test", registrationCode: "GTH-3" },
  ];
  state.sentTo = [];
  state.failEmails = new Set(["vikram@example.test"]);

  const summary = await cancellation.notifyEventCancellation({
    _id: "event-1",
    slug: "tech-summit",
    name: "Tech Summit",
    date: new Date("2027-02-18T00:00:00+05:30"),
    startTime: "14:30",
    organizerName: "Gatherly Org",
    contactEmail: "team@gatherly.test",
  });

  assert.deepEqual(summary, {
    total: 3,
    sent: 2,
    failed: 1,
    notConfigured: 0,
  });
  assert.equal(state.sentTo.length, 2);
  assert.equal(state.sentTo[0]?.eventDate, "18-02-2027");
  assert.equal(state.sentTo[0]?.startTime, "02:30 PM");
  assert.equal(
    state.sentTo[0]?.ticketUrl,
    `${mockBaseUrl}/event/tech-summit/success/GTH-1`,
  );
});

test("notifyEventCancellation exits early when an event has zero registrations", async () => {
  state.registrations = [];
  state.sentTo = [];
  state.failEmails = new Set();

  const summary = await cancellation.notifyEventCancellation({
    _id: "event-2",
    slug: "empty-event",
    name: "Empty Event",
    date: new Date("2027-02-18T00:00:00+05:30"),
    startTime: "10:00",
  });

  assert.deepEqual(summary, {
    total: 0,
    sent: 0,
    failed: 0,
    notConfigured: 0,
  });
  assert.equal(state.sentTo.length, 0);
});
