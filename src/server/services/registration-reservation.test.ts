import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RegistrationReservationError,
  reserveRegistration,
  type RegistrationEvent,
  type RegistrationReservationAdapter,
} from "@/server/services/registration-reservation";

import type { RegistrationFieldSnapshot } from "@/server/services/registration-form-history";

type Session = { id: string };
type State = {
  event: RegistrationEvent;
  ticketQuantity: number;
  ticketSold: number;
  ticketActive: boolean;
  eventRegistrations: number;
  registrations: {
    email: string;
    registrationCode: string;
    formFieldSnapshots?: RegistrationFieldSnapshot[];
  }[];
  failInsert: boolean;
};

function createState(overrides: Partial<RegistrationEvent> = {}): State {
  return {
    event: {
      id: "event-1",
      slug: "test-event",
      name: "Test event",
      date: new Date("2027-01-15T00:00:00.000Z"),
      startTime: "10:00",
      endTime: "11:00",
      status: "PUBLISHED",
      ...overrides,
    },
    ticketQuantity: 2,
    ticketSold: 0,
    ticketActive: true,
    eventRegistrations: 0,
    registrations: [],
    failInsert: false,
  };
}

function createAdapter(
  state: State,
  options: { supportsTransactions?: boolean } = {},
) {
  const session = { id: "session" };
  let queue = Promise.resolve();
  const adapter: RegistrationReservationAdapter<Session | null> = {
    async transaction<T>(work: (activeSession: Session | null) => Promise<T>) {
      if (options.supportsTransactions === false) {
        throw Object.assign(new Error("Transactions are not supported"), {
          code: 20,
        });
      }
      const previous = queue;
      let release = () => {};
      queue = new Promise<void>((resolve) => {
        release = resolve;
      });
      await previous;
      const before = {
        ticketSold: state.ticketSold,
        eventRegistrations: state.eventRegistrations,
        registrations: [...state.registrations],
      };
      try {
        return await work(session);
      } catch (error) {
        state.ticketSold = before.ticketSold;
        state.eventRegistrations = before.eventRegistrations;
        state.registrations = before.registrations;
        throw error;
      } finally {
        release();
      }
    },
    async getEvent(slug) {
      return state.event.slug === slug ? state.event : null;
    },
    async hasDuplicate(_eventId, email) {
      return state.registrations.some(
        (registration) => registration.email === email,
      );
    },
    async reserveTicket(_eventId, ticketId) {
      if (
        ticketId !== "ticket-1" ||
        !state.ticketActive ||
        state.ticketSold >= state.ticketQuantity
      ) {
        return null;
      }
      state.ticketSold += 1;
      return { id: ticketId, name: "General Admission" };
    },
    async reserveEvent(event, now) {
      if (event.status !== "PUBLISHED") return false;
      if (event.registrationStart && event.registrationStart > now)
        return false;
      if (event.registrationEnd && event.registrationEnd < now) return false;
      if (
        event.maxRegistrations !== undefined &&
        event.maxRegistrations !== null &&
        state.eventRegistrations >= event.maxRegistrations
      ) {
        return false;
      }
      state.eventRegistrations += 1;
      return true;
    },
    async createRegistration(input) {
      if (state.failInsert) throw new Error("Insert failed");
      state.registrations.push({
        email: input.email,
        registrationCode: input.registrationCode,
        formFieldSnapshots: input.formFieldSnapshots,
      });
      return {
        id: `registration-${state.registrations.length}`,
        registrationCode: input.registrationCode,
      };
    },
    async rollbackReservation(eventId, ticketId, rollbackEvent) {
      assert.equal(eventId, "event-1");
      assert.equal(ticketId, "ticket-1");
      state.ticketSold -= 1;
      if (rollbackEvent) state.eventRegistrations -= 1;
    },
  };
  return adapter;
}

function input(
  overrides: Partial<Parameters<typeof reserveRegistration>[1]> = {},
) {
  return {
    slug: "test-event",
    ticketId: "ticket-1",
    registrationCode: "GT123456-ABCD1234",
    name: "Attendee",
    email: "attendee@example.com",
    phone: "+1 555 010 2000",
    answers: {},
    ...overrides,
  };
}

test("simultaneous registrations cannot oversell the last ticket", async () => {
  const state = createState();
  state.ticketQuantity = 1;
  const adapter = createAdapter(state);
  const results = await Promise.allSettled([
    reserveRegistration(adapter, input()),
    reserveRegistration(
      adapter,
      input({
        email: "another@example.com",
        registrationCode: "GT123456-ABCD5678",
      }),
    ),
  ]);

  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(state.ticketSold, 1);
  assert.equal(state.eventRegistrations, 1);
  assert.equal(state.registrations.length, 1);
});

test("event-wide capacity is enforced when ticket capacity is larger", async () => {
  const state = createState({ maxRegistrations: 1 });
  const adapter = createAdapter(state);
  const results = await Promise.allSettled([
    reserveRegistration(adapter, input()),
    reserveRegistration(
      adapter,
      input({
        email: "another@example.com",
        registrationCode: "GT123456-ABCD5678",
      }),
    ),
  ]);

  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(state.ticketSold, 1);
  assert.equal(state.eventRegistrations, 1);
  assert.equal(state.registrations.length, 1);
});

test("simultaneous duplicate emails create one registration", async () => {
  const state = createState();
  const adapter = createAdapter(state);
  const results = await Promise.allSettled([
    reserveRegistration(adapter, input()),
    reserveRegistration(
      adapter,
      input({ registrationCode: "GT123456-ABCD5678" }),
    ),
  ]);

  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(state.registrations.length, 1);
});

test("invalid tickets and unavailable events do not reserve capacity", async () => {
  const state = createState();
  const adapter = createAdapter(state);
  await assert.rejects(
    reserveRegistration(adapter, input({ ticketId: "other-event-ticket" })),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "TICKET_UNAVAILABLE",
  );
  for (const status of ["DRAFT", "CLOSED", "CANCELLED"] as const) {
    const unavailable = createState({ status });
    await assert.rejects(
      reserveRegistration(createAdapter(unavailable), input()),
    );
    assert.equal(unavailable.ticketSold, 0);
    assert.equal(unavailable.eventRegistrations, 0);
  }
  assert.equal(state.ticketSold, 0);
  assert.equal(state.eventRegistrations, 0);
  assert.equal(state.registrations.length, 0);
});

test("registration windows are checked inside the reservation workflow", async () => {
  const future = createState({
    registrationStart: new Date(Date.now() + 60_000),
  });
  await assert.rejects(
    reserveRegistration(createAdapter(future), input()),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "REGISTRATION_NOT_OPEN",
  );

  const ended = createState({
    registrationEnd: new Date(Date.now() - 60_000),
  });
  await assert.rejects(
    reserveRegistration(createAdapter(ended), input()),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "REGISTRATION_CLOSED",
  );
});

test("transaction abort does not consume capacity after registration insert failure", async () => {
  const state = createState();
  state.failInsert = true;
  await assert.rejects(reserveRegistration(createAdapter(state), input()));
  assert.equal(state.ticketSold, 0);
  assert.equal(state.eventRegistrations, 0);
  assert.equal(state.registrations.length, 0);
});

test("standalone Mongo fallback rolls counters back after insert failure", async () => {
  const state = createState();
  state.failInsert = true;
  await assert.rejects(
    reserveRegistration(
      createAdapter(state, { supportsTransactions: false }),
      input(),
    ),
  );
  assert.equal(state.ticketSold, 0);
  assert.equal(state.eventRegistrations, 0);
  assert.equal(state.registrations.length, 0);
});

test("archived or inactive ticket categories reject new registrations", async () => {
  const state = createState();
  state.ticketActive = false;

  await assert.rejects(
    reserveRegistration(createAdapter(state), input()),
    (error: unknown) =>
      error instanceof RegistrationReservationError &&
      error.code === "TICKET_UNAVAILABLE",
  );
  assert.equal(state.ticketSold, 0);
  assert.equal(state.eventRegistrations, 0);
  assert.equal(state.registrations.length, 0);
});

test("registration persists submitted form field snapshots", async () => {
  const state = createState();
  const snapshots: RegistrationFieldSnapshot[] = [
    { key: "custom_org", label: "Organization", type: "text", order: 0 },
  ];

  await reserveRegistration(
    createAdapter(state),
    input({ formFieldSnapshots: snapshots }),
  );

  assert.deepEqual(state.registrations[0]?.formFieldSnapshots, snapshots);
});
