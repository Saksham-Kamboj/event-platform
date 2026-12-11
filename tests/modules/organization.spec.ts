import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { captureStepScreenshot } from "../support/screenshots";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";

const env = loadTestEnv();

test.describe("Organization Dashboard Module", () => {
  test("verifies organization overview, events list, and profile workspace", async ({
    browser,
  }, testInfo) => {
    test.skip(
      !env.orgAccount.password,
      "DEMO_ORG_PASSWORD / TEST_ORG_PASSWORD is required",
    );

    await withRecordedModuleSession(
      browser,
      testInfo,
      "organization-dashboard.webm",
      "organization-dashboard",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const dashboard = new DashboardPage(page);

        await auth.gotoLogin();
        await auth.login(env.orgAccount.email, env.orgAccount.password);
        await dashboard.expectOrgOverviewLoaded();
        await expect(page.getByText(/total events/i)).toBeVisible();
        await expect(page.getByText(/published events/i)).toBeVisible();
        await captureStepScreenshot(
          page,
          testInfo,
          "organization-dashboard",
          "01-org-overview",
        );

        await dashboard.openEventsList();
        await captureStepScreenshot(
          page,
          testInfo,
          "organization-dashboard",
          "02-org-events-list",
        );

        await dashboard.openProfile();
        await captureStepScreenshot(
          page,
          testInfo,
          "organization-dashboard",
          "03-org-profile",
        );
      },
    );
  });
});
