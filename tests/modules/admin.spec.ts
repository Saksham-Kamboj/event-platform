import { test, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { cleanupLocalTestRecords } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { buildTestEventData } from "../support/test-data";
import { AdminPage } from "../support/pages/admin.page";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { EventSetupPage } from "../support/pages/event-setup.page";
import { ProfilePage } from "../support/pages/profile.page";

const env = loadTestEnv();
const createdEventPrefixes: string[] = [];

test.describe("Admin Dashboard Module", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ eventNamePrefixes: createdEventPrefixes });
  });

  test("covers admin overview, profile update, organization access, event takedown, and delete", async ({
    browser,
  }, testInfo) => {
    test.skip(
      !env.adminAccount.password || !env.orgAccount.password,
      "ADMIN_* and DEMO_ORG_* credentials are required",
    );

    const data = buildTestEventData("E2E-Admin");
    createdEventPrefixes.push(data.eventName);

    await withRecordedModuleSession(
      browser,
      testInfo,
      "admin-dashboard.webm",
      "admin-dashboard",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const dashboard = new DashboardPage(page);
        const setup = new EventSetupPage(page);
        const admin = new AdminPage(page);
        const profile = new ProfilePage(page);

        // Publish a fresh event so admin takedown + delete can run without registrations.
        await auth.gotoLogin();
        await auth.login(env.orgAccount.email, env.orgAccount.password);
        await dashboard.openCreateEventFromDashboard();
        const eventId = await setup.createEvent(data);
        await setup.saveMediaStep(eventId, data);
        await setup.configureTicketsStep(eventId, data);
        await setup.configureRegistrationFormStep(eventId, data);
        await setup.configureLandingPageStep(eventId, data);
        await setup.completeFinalReviewStep(eventId);
        await setup.publishEventStep();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "01-org-event-published",
        );

        await auth.logoutFromSidebar();
        await auth.gotoLogin();
        await auth.login(env.adminAccount.email, env.adminAccount.password);

        // Overview page + metric cards + shortcut CTAs
        await admin.expectOverviewLoaded();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "02-admin-overview",
        );

        // Admin profile view + update (restore afterward for later runs)
        await profile.openFromAccountMenu();
        const originalAdminProfile = await profile.readFormValues();
        await profile.expectAccountSummary({
          name: originalAdminProfile.name,
          email: originalAdminProfile.email,
          phone: originalAdminProfile.phone,
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "03-admin-profile",
        );
        const updatedAdminPhone = "+91 90000 22233";
        const updatedAdminDescription = `E2E admin profile update ${Date.now()}`;
        await profile.updateProfile({
          phone: updatedAdminPhone,
          description: updatedAdminDescription,
        });
        await profile.expectAccountSummary({
          name: originalAdminProfile.name,
          email: originalAdminProfile.email,
          phone: updatedAdminPhone,
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "04-admin-profile-updated",
        );
        await profile.updateProfile({
          phone: originalAdminProfile.phone,
          description: originalAdminProfile.description,
        });
        await admin.openOverviewFromSidebar();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "05-admin-overview-after-profile",
        );

        // Organizations page via overview CTA
        await admin.openOrganizations();
        await admin.expectOrganizationListed(env.orgAccount.email);
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "06-admin-organizations",
        );

        // Deactivate then restore organization access
        await admin.setOrganizationAccess(env.orgAccount.email, false);
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "07-organization-deactivated",
        );
        await admin.setOrganizationAccess(env.orgAccount.email, true);
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "08-organization-reactivated",
        );

        // Return to overview via sidebar, then open events via Review events CTA
        await admin.openOverviewFromSidebar();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "09-admin-overview-sidebar",
        );
        await admin.openEvents();
        await admin.expectEventListed(data.eventName);
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "10-admin-events",
        );

        // Take down the published event
        await admin.takeDownEvent(data.eventName);
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "11-event-taken-down",
        );

        // Delete the cancelled event (no registrations)
        await admin.deleteCancelledEvent(data.eventName);
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "12-event-deleted",
        );

        // Sidebar Events navigation still works after mutations
        await admin.openOrganizationsFromSidebar();
        await admin.expectOrganizationListed(env.orgAccount.email);
        await admin.openEventsFromSidebar();
        await captureStepScreenshot(
          page,
          testInfo,
          "admin-dashboard",
          "13-admin-events-sidebar",
        );
      },
    );
  });
});
