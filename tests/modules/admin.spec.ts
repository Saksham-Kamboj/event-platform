import { test, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { captureStepScreenshot } from "../support/screenshots";
import { AdminPage } from "../support/pages/admin.page";
import { AuthPage } from "../support/pages/auth.page";

const env = loadTestEnv();

test.describe("Admin Dashboard Module", () => {
  test("verifies admin overview metrics, organizations, and events moderation views", async ({
    browser,
  }, testInfo) => {
    test.skip(
      !env.adminAccount.password,
      "ADMIN_PASSWORD / TEST_ADMIN_PASSWORD is required",
    );

    await withRecordedModuleSession(
      browser,
      testInfo,
      "admin-dashboard.webm",
      "admin-dashboard",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const admin = new AdminPage(page);

        await auth.gotoLogin();
        await auth.login(env.adminAccount.email, env.adminAccount.password);
        await admin.expectOverviewLoaded();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "01-admin-overview",
        );

        await admin.openOrganizations();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "02-admin-organizations",
        );

        await admin.openEvents();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "03-admin-events",
        );
      },
    );
  });
});
