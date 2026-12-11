import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { cleanupLocalTestRecords } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";

const env = loadTestEnv();
const testOrgPrefix = "e2e-auth-org-";

test.describe("Authentication Module", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ orgEmailPrefixes: [testOrgPrefix] });
  });

  test("registers an organization, signs in, requests password reset, and logs out", async ({
    browser,
  }, testInfo) => {
    const uniqueEmail = `${testOrgPrefix}${Date.now()}@example.com`;
    const password = "TestOrgPassword123!";

    await withRecordedModuleSession(
      browser,
      testInfo,
      "authentication.webm",
      "authentication",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const dashboard = new DashboardPage(page);

        await auth.gotoRegister();
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "01-register-page",
        );

        await auth.registerOrganization({
          name: "E2E Auth Organization",
          email: uniqueEmail,
          phone: "+91 98111 22334",
          password,
          description: "Automated Playwright authentication verification org.",
        });
        await expect(
          page.getByText(/account created|welcome back/i).first(),
        ).toBeVisible();
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "02-register-success-login",
        );

        await auth.login(uniqueEmail, password);
        await dashboard.expectOrgOverviewLoaded();
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "03-authenticated-dashboard",
        );

        await dashboard.openProfile();
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "04-profile-password-reset-card",
        );

        await auth.logoutFromSidebar();
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "05-logged-out-home",
        );

        await auth.gotoForgotPassword();
        await auth.submitForgotPassword(env.orgAccount.email);
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "06-forgot-password-submitted",
        );
      },
    );
  });
});
