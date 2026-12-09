import assert from "node:assert/strict";
import { before, mock, test } from "node:test";

type TestSession = {
  user?: {
    role?: "ORG" | "ADMIN";
    orgId?: string;
  };
} | null;

let currentSession: TestSession = null;
const observed = { eventFilter: null as Record<string, unknown> | null };

function getObservedEventFilter() {
  return observed.eventFilter;
}

mock.module("@/auth", {
  exports: {
    auth: async () => currentSession,
  },
});
mock.module("@/lib/db", {
  exports: {
    connectDB: async () => undefined,
  },
});
mock.module("@/models/event", {
  exports: {
    EventModel: {
      findOne(filter: Record<string, unknown>) {
        observed.eventFilter = filter;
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

let eventActions: typeof import("@/server/actions/events");
let adminActions: typeof import("@/server/actions/admin");
let ticketActions: typeof import("@/server/actions/ticket-categories");
let registrationFormActions: typeof import("@/server/actions/registration-forms");
let landingPageActions: typeof import("@/server/actions/landing-pages");
let profileActions: typeof import("@/server/actions/profile");
let organizationQueries: typeof import("@/server/queries/events");
let organizationDashboardQueries: typeof import("@/server/queries/dashboard");
let eventManagementQueries: typeof import("@/server/queries/event-management");
let registrationFormQueries: typeof import("@/server/queries/registration-forms");
let ticketCategoryQueries: typeof import("@/server/queries/ticket-categories");
let landingPageQueries: typeof import("@/server/queries/landing-pages");
let profileQueries: typeof import("@/server/queries/profile");
let adminQueries: typeof import("@/server/queries/admin");
let uploadRoute: typeof import("@/app/api/upload/route");
let exportRoute: typeof import("@/app/api/events/[eventId]/participants/export/route");

before(async () => {
  [
    eventActions,
    adminActions,
    ticketActions,
    registrationFormActions,
    landingPageActions,
    profileActions,
    organizationQueries,
    organizationDashboardQueries,
    eventManagementQueries,
    registrationFormQueries,
    ticketCategoryQueries,
    landingPageQueries,
    profileQueries,
    adminQueries,
    uploadRoute,
    exportRoute,
  ] = await Promise.all([
    import("@/server/actions/events"),
    import("@/server/actions/admin"),
    import("@/server/actions/ticket-categories"),
    import("@/server/actions/registration-forms"),
    import("@/server/actions/landing-pages"),
    import("@/server/actions/profile"),
    import("@/server/queries/events"),
    import("@/server/queries/dashboard"),
    import("@/server/queries/event-management"),
    import("@/server/queries/registration-forms"),
    import("@/server/queries/ticket-categories"),
    import("@/server/queries/landing-pages"),
    import("@/server/queries/profile"),
    import("@/server/queries/admin"),
    import("@/app/api/upload/route"),
    import("@/app/api/events/[eventId]/participants/export/route"),
  ]);
});

test("direct organization action calls reject anonymous, admin, and inactive-shaped sessions", async () => {
  for (const session of [
    null,
    { user: { role: "ADMIN" as const, orgId: "admin-id" } },
    { user: {} },
  ]) {
    currentSession = session;
    assert.deepEqual(await eventActions.createEvent({}), {
      ok: false,
      error: "Organization access is required",
    });
    assert.equal((await eventActions.updateEvent("event-id", {})).ok, false);
    assert.equal((await eventActions.publishEvent("event-id")).ok, false);
    assert.equal((await eventActions.unpublishEvent("event-id")).ok, false);
    assert.equal(
      (await eventActions.closeEventRegistrations("event-id")).ok,
      false,
    );
    assert.equal((await eventActions.cancelEvent("event-id")).ok, false);
    assert.equal(
      (await eventActions.deleteOrganizationEvent("event-id")).ok,
      false,
    );
    assert.equal(
      (await ticketActions.saveTicketCategory("event-id", null, {})).ok,
      false,
    );
    assert.equal(
      (await ticketActions.deleteTicketCategory("event-id", "category-id"))
        .ok,
      false,
    );
    assert.equal(
      (
        await ticketActions.setTicketCategoryActive(
          "event-id",
          "category-id",
          { isActive: false },
        )
      ).ok,
      false,
    );
    assert.equal(
      (await registrationFormActions.saveRegistrationForm("event-id", {})).ok,
      false,
    );
    assert.equal(
      (await landingPageActions.saveLandingPage("event-id", {})).ok,
      false,
    );
  }
});

test("direct admin action calls reject anonymous and organization sessions", async () => {
  const inputId = "507f1f77bcf86cd799439011";
  for (const session of [
    null,
    { user: { role: "ORG" as const, orgId: "org-id" } },
    { user: {} },
  ]) {
    currentSession = session;
    assert.equal(
      (
        await adminActions.setOrganizationStatus({
          organizationId: inputId,
          isActive: false,
        })
      ).ok,
      false,
    );
    assert.equal(
      (await adminActions.takeDownEvent({ eventId: inputId })).ok,
      false,
    );
    assert.equal(
      (await adminActions.deleteCancelledEvent({ eventId: inputId })).ok,
      false,
    );
  }
});

test("protected profile action rejects sessions without a verified account", async () => {
  for (const session of [null, { user: {} }]) {
    currentSession = session;
    assert.equal(
      (await profileActions.updateAccountProfile(new FormData())).ok,
      false,
    );
  }
});

test("organization and admin queries deny direct calls from the wrong role", async () => {
  const eventId = "507f1f77bcf86cd799439011";
  currentSession = {
    user: { role: "ADMIN", orgId: "507f1f77bcf86cd799439012" },
  };
  assert.equal(
    await organizationDashboardQueries.getOrganizationDashboardData(),
    null,
  );
  assert.equal(await organizationQueries.getOrganizationEventOptions(), null);
  assert.equal(await organizationQueries.getOrganizationEvents(), null);
  assert.equal(await organizationQueries.getOwnedEvent(eventId), null);
  assert.equal(
    await registrationFormQueries.getOwnedRegistrationForm(eventId),
    null,
  );
  assert.equal(
    await ticketCategoryQueries.getOwnedTicketCategories(eventId),
    null,
  );
  assert.equal(await landingPageQueries.getOwnedLandingPage(eventId), null);
  assert.equal(
    await eventManagementQueries.getEventManagementOverview(eventId),
    null,
  );
  assert.equal(
    await eventManagementQueries.getEventParticipants(eventId, { page: 1 }),
    null,
  );
  assert.equal(
    await eventManagementQueries.getEventParticipantDetails(eventId, eventId),
    null,
  );

  currentSession = { user: {} };
  assert.equal(await profileQueries.getAccountProfile(), null);

  currentSession = {
    user: { role: "ORG", orgId: "507f1f77bcf86cd799439013" },
  };
  assert.equal(await adminQueries.getAdminPlatformSummary(), null);
  assert.equal(await adminQueries.getOrganizationsForAdmin(), null);
  assert.equal(await adminQueries.getAdminEvents({ page: 1 }), null);
});

test("organization event deletion scopes its lookup to the active session organization", async () => {
  currentSession = { user: { role: "ORG", orgId: "session-org-id" } };
  observed.eventFilter = null;

  const result = await eventActions.deleteOrganizationEvent(
    "507f1f77bcf86cd799439011",
  );

  assert.equal(result.ok, false);
  assert.equal(getObservedEventFilter()?.organizationId, "session-org-id");
});

test("upload API rejects anonymous and non-organization sessions directly", async () => {
  const request = new Request("https://gatherly.test/api/upload", {
    method: "POST",
    headers: { origin: "https://gatherly.test" },
  });

  currentSession = null;
  assert.equal((await uploadRoute.POST(request)).status, 401);

  currentSession = { user: { role: "ADMIN", orgId: "admin-id" } };
  assert.equal((await uploadRoute.POST(request)).status, 403);
});

test("CSV export rejects unauthorized roles and scopes event lookup to the session organization", async () => {
  const context = {
    params: Promise.resolve({ eventId: "507f1f77bcf86cd799439011" }),
  };
  const request = new Request("https://gatherly.test/api/export");

  currentSession = null;
  assert.equal((await exportRoute.GET(request, context)).status, 401);

  currentSession = { user: { role: "ADMIN", orgId: "admin-id" } };
  assert.equal((await exportRoute.GET(request, context)).status, 403);

  currentSession = { user: { role: "ORG", orgId: "session-org-id" } };
  observed.eventFilter = null;
  assert.equal((await exportRoute.GET(request, context)).status, 404);
  assert.equal(getObservedEventFilter()?.organizationId, "session-org-id");
});
