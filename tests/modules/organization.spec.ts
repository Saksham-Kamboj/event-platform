import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { captureStepScreenshot } from "../support/screenshots";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { ProfilePage } from "../support/pages/profile.page";

const env = loadTestEnv();

test.describe("Organization Dashboard Module", () => {
  test("verifies organization overview, events list, profile view, and profile update", async ({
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
        const profile = new ProfilePage(page);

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

        await profile.openFromAccountMenu();
        const original = await profile.readFormValues();
        await profile.expectAccountSummary({
          name: original.name,
          email: original.email,
          phone: original.phone,
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "organization-dashboard",
          "03-org-profile",
        );

        const updatedPhone = "+91 90000 11122";
        const updatedDescription = `E2E profile update ${Date.now()}`;
        await profile.updateProfile({
          phone: updatedPhone,
          description: updatedDescription,
        });
        await profile.expectAccountSummary({
          name: original.name,
          email: original.email,
          phone: updatedPhone,
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "organization-dashboard",
          "04-org-profile-updated",
        );

        // Restore demo organization contact details for later runs.
        await profile.updateProfile({
          phone: original.phone,
          description: original.description,
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "organization-dashboard",
          "05-org-profile-restored",
        );
      },
    );
  });
});
