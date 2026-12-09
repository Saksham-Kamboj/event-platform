import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createEventSetup,
  type EventSetupAdapter,
} from "@/server/services/event-setup";

type EventRecord = { id: string };
type Session = { token: string };
type Step = "ticket" | "fields" | "landingPage";

function createAdapter(failAt?: Step) {
  const state = {
    events: [] as string[],
    tickets: [] as string[],
    fields: [] as string[],
    landingPages: [] as string[],
  };
  const session = { token: "transaction-session" };
  const sessions: Session[] = [];

  const adapter: EventSetupAdapter<Session, EventRecord> = {
    async transaction<T>(work: (activeSession: Session) => Promise<T>) {
      const snapshot = {
        events: [...state.events],
        tickets: [...state.tickets],
        fields: [...state.fields],
        landingPages: [...state.landingPages],
      };
      try {
        return await work(session);
      } catch (error) {
        Object.assign(state, snapshot);
        throw error;
      }
    },
    async createEvent(activeSession) {
      sessions.push(activeSession);
      state.events.push("event-1");
      return { id: "event-1" };
    },
    async createDefaultTicket(event, activeSession) {
      sessions.push(activeSession);
      if (failAt === "ticket") throw new Error("ticket failed");
      state.tickets.push(event.id);
    },
    async createDefaultFields(event, activeSession) {
      sessions.push(activeSession);
      if (failAt === "fields") throw new Error("fields failed");
      state.fields.push(event.id);
    },
    async createLandingPage(event, activeSession) {
      sessions.push(activeSession);
      if (failAt === "landingPage") throw new Error("landing page failed");
      state.landingPages.push(event.id);
    },
  };

  return { adapter, state, sessions, session };
}

test("event setup creates every required record in one transaction", async () => {
  const { adapter, state, sessions, session } = createAdapter();
  const event = await createEventSetup(adapter);

  assert.deepEqual(event, { id: "event-1" });
  assert.deepEqual(state, {
    events: ["event-1"],
    tickets: ["event-1"],
    fields: ["event-1"],
    landingPages: ["event-1"],
  });
  assert.equal(sessions.length, 4);
  assert.ok(sessions.every((activeSession) => activeSession === session));
});

for (const step of ["ticket", "fields", "landingPage"] as const) {
  test(`event setup rolls back if ${step} creation fails`, async () => {
    const { adapter, state } = createAdapter(step);

    await assert.rejects(createEventSetup(adapter));
    assert.deepEqual(state, {
      events: [],
      tickets: [],
      fields: [],
      landingPages: [],
    });
  });
}
