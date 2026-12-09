import assert from "node:assert/strict";
import test from "node:test";
import {
  applyActiveAccountToSession,
  administratorScope,
  isSessionVersionCurrent,
  organizationScope,
} from "@/server/authorization-scope";

test("organization scope only comes from an organization session", () => {
  assert.equal(organizationScope(null), null);
  assert.equal(organizationScope({ role: "ADMIN", orgId: "admin-id" }), null);
  assert.equal(organizationScope({ role: "ORG" }), null);
  assert.deepEqual(
    organizationScope({ role: "ORG", orgId: "session-org", name: "Org" }),
    { organizationId: "session-org", name: "Org" },
  );
});

test("administrator scope only comes from an administrator session", () => {
  assert.equal(administratorScope(null), null);
  assert.equal(administratorScope({ role: "ORG", orgId: "org-id" }), null);
  assert.equal(administratorScope({ role: "ADMIN" }), null);
  assert.deepEqual(administratorScope({ role: "ADMIN", orgId: "admin-id" }), {
    administratorId: "admin-id",
  });
});

test("password reset invalidates earlier session versions", () => {
  assert.equal(isSessionVersionCurrent(undefined, 0), true);
  assert.equal(isSessionVersionCurrent(2, 2), true);
  assert.equal(isSessionVersionCurrent(1, 2), false);
});

test("inactive or missing accounts lose all privileged session identity", () => {
  const session = {
    user: {
      orgId: "old-org",
      role: "ORG" as const,
      name: "Former organizer",
      email: "former@example.com",
      logoUrl: "https://example.com/logo.png",
    },
  };

  applyActiveAccountToSession(session, {
    id: "old-org",
    name: "Former organizer",
    email: "former@example.com",
    role: "ORG",
    isActive: false,
    logoUrl: "https://example.com/logo.png",
  });

  assert.equal(session.user.orgId, undefined);
  assert.equal(session.user.role, undefined);
  assert.equal(session.user.name, null);
  assert.equal(session.user.email, null);
  assert.equal(session.user.logoUrl, null);
});

test("active accounts refresh their current organization identity into the session", () => {
  const session = { user: { orgId: "old-org", role: "ORG" as const } };
  applyActiveAccountToSession(session, {
    id: "active-org",
    name: "Current organization",
    email: "current@example.com",
    role: "ORG",
    isActive: true,
    logoUrl: null,
  });

  assert.deepEqual(session.user, {
    orgId: "active-org",
    role: "ORG",
    name: "Current organization",
    email: "current@example.com",
    logoUrl: null,
  });
});
