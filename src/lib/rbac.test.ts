import assert from "node:assert/strict";
import test from "node:test";
import { authorizeDashboardPath } from "@/lib/rbac";
import { routes } from "@/lib/routes";

test("unauthenticated dashboard access redirects to sign in", () => {
  assert.deepEqual(
    authorizeDashboardPath(undefined, routes.dashboard.admin.home, false),
    { allowed: false, redirectTo: routes.auth.login },
  );
});

test("organization accounts can access organization routes", () => {
  assert.deepEqual(
    authorizeDashboardPath("ORG", routes.dashboard.events.create, true),
    { allowed: true },
  );
});

test("organization accounts can access the events list", () => {
  assert.deepEqual(
    authorizeDashboardPath("ORG", routes.dashboard.events.list, true),
    { allowed: true },
  );
});

test("organization accounts cannot access administrator routes", () => {
  assert.deepEqual(
    authorizeDashboardPath("ORG", routes.dashboard.admin.events, true),
    { allowed: false, redirectTo: routes.dashboard.home },
  );
});

test("administrators can access administrator routes", () => {
  assert.deepEqual(
    authorizeDashboardPath("ADMIN", routes.dashboard.admin.organizations, true),
    { allowed: true },
  );
});

test("administrators cannot access organization event routes", () => {
  assert.deepEqual(
    authorizeDashboardPath("ADMIN", routes.dashboard.events.create, true),
    { allowed: false, redirectTo: routes.dashboard.admin.home },
  );
});

test("administrators are redirected from the dashboard root", () => {
  assert.deepEqual(
    authorizeDashboardPath("ADMIN", routes.dashboard.home, true),
    { allowed: false, redirectTo: routes.dashboard.admin.home },
  );
});

test("unknown dashboard routes are denied by default", () => {
  assert.deepEqual(
    authorizeDashboardPath("ORG", `${routes.dashboard.home}/unknown`, true),
    { allowed: false, redirectTo: routes.dashboard.home },
  );
});
