import assert from "node:assert/strict";
import { before, mock, test } from "node:test";

const state = {
  session: null as { user?: { role?: string; orgId?: string } } | null,
  eventFilter: null as Record<string, unknown> | null,
};
const eventId = "507f1f77bcf86cd799439011";

mock.module("@/auth", {
  exports: { auth: async () => state.session },
});
mock.module("@/lib/db", {
  exports: { connectDB: async () => undefined },
});
mock.module("@/models/event", {
  exports: {
    EventModel: {
      findOne(filter: Record<string, unknown>) {
        state.eventFilter = filter;
        return {
          select() {
            return this;
          },
          lean: async () => null,
        };
      },
    },
  },
});
mock.module("@/models/registration", {
  exports: { RegistrationModel: { findOne: async () => null } },
});
mock.module("@/server/uploads/registration-files", {
  exports: {
    isRegistrationFileReference: () => false,
    createRegistrationFileDownloadUrl: () => "https://private.invalid/file",
  },
});

let fileRoute: typeof import("@/app/api/events/[eventId]/participants/[registrationId]/files/[fieldKey]/route");

before(async () => {
  fileRoute =
    await import("@/app/api/events/[eventId]/participants/[registrationId]/files/[fieldKey]/route");
});

const request = new Request("https://gatherly.test/private-file");
const params = Promise.resolve({
  eventId,
  registrationId: "507f1f77bcf86cd799439012",
  fieldKey: "identity_document",
});

test("private registration file route rejects anonymous callers", async () => {
  state.session = null;
  const response = await fileRoute.GET(request, { params });
  assert.equal(response.status, 401);
  assert.equal(state.eventFilter, null);
});

test("organization file lookup is scoped to its authenticated organization", async () => {
  state.session = { user: { role: "ORG", orgId: "session-org" } };
  const response = await fileRoute.GET(request, { params });
  assert.equal(response.status, 404);
  assert.deepEqual(state.eventFilter, {
    _id: eventId,
    organizationId: "session-org",
  });
});
