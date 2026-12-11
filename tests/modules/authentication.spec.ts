import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { cleanupLocalTestRecords } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { ProfilePage } from "../support/pages/profile.page";

const env = loadTestEnv();
const testOrgPrefix = "e2e-auth-org-";

test.describe("Authentication Module", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ orgEmailPrefixes: [testOrgPrefix] });
  });

  test("registers an organization, signs in, updates profile, requests password reset, and logs out", async ({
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
        const profile = new ProfilePage(page);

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

        await profile.openFromAccountMenu();
        await profile.expectAccountSummary({
          name: "E2E Auth Organization",
          email: uniqueEmail,
          phone: "+91 98111 22334",
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "04-profile-view",
        );

        await profile.updateProfile({
          name: "E2E Auth Organization Updated",
          phone: "+91 98111 22999",
          description:
            "Updated profile details from Playwright authentication.",
        });
        await profile.expectAccountSummary({
          name: "E2E Auth Organization Updated",
          email: uniqueEmail,
          phone: "+91 98111 22999",
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "05-profile-updated",
        );

        await expect(
          page.getByRole("button", { name: /send password reset link/i }),
        ).toBeVisible();
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "06-profile-password-reset-card",
        );

        await auth.logoutFromSidebar();
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "07-logged-out-home",
        );

        await auth.gotoForgotPassword();
        await auth.submitForgotPassword(env.orgAccount.email);
        await captureStepScreenshot(
          page,
          testInfo,
          "authentication",
          "08-forgot-password-submitted",
        );
      },
    );
  });
});
