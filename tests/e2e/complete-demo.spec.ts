import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv, validateTestCredentials } from "../support/env";
import { cleanupLocalTestRecords, demoPauses } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { buildTestEventData } from "../support/test-data";
import { AdminPage } from "../support/pages/admin.page";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { EventSetupPage } from "../support/pages/event-setup.page";
import { ParticipantsPage } from "../support/pages/participants.page";
import { ProfilePage } from "../support/pages/profile.page";
import { PublicEventPage } from "../support/pages/public-event.page";

const env = loadTestEnv();
const createdEventPrefixes: string[] = [];

test.describe("Complete Continuous E2E Demo", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ eventNamePrefixes: createdEventPrefixes });
  });

  test("records the complete Gatherly E2E journey in one continuous 1x video", async ({
    browser,
  }, testInfo) => {
    validateTestCredentials(env);

    const data = buildTestEventData("E2E-Demo");
    createdEventPrefixes.push(data.eventName);

    await withRecordedModuleSession(
      browser,
      testInfo,
      "complete-demo.webm",
      "complete-demo",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const dashboard = new DashboardPage(page);
        const setup = new EventSetupPage(page);
        const publicEvent = new PublicEventPage(page);
        const participants = new ParticipantsPage(page);
        const profile = new ProfilePage(page);
        const admin = new AdminPage(page);

        // 1. Open public homepage
        await page.goto("/");
        await expect(
          page.getByRole("heading", { name: /bring your next big event/i }),
        ).toBeVisible();
        await demoPauses.afterNavigation(page);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "01-homepage",
        );

        // 2. Open login page
        await auth.gotoLogin();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "02-login-page",
        );

        // 3 & 4. Login as ORG and verify organization dashboard
        await auth.login(env.orgAccount.email, env.orgAccount.password);
        await dashboard.expectOrgOverviewLoaded();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "03-org-dashboard",
        );

        // 5. Open events list
        await dashboard.openEventsList();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "04-events-list",
        );

        // 6. Open create event & create a new event
        await dashboard.openCreateEventFromDashboard();
        const eventId = await setup.createEvent(data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "05-event-created",
        );

        // 7. Configure event media and registration window
        await setup.saveMediaStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "06-event-media",
        );

        // 8. Configure ticket categories
        await setup.configureTicketsStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "07-tickets-configured",
        );

        // 9. Configure registration form
        await setup.configureRegistrationFormStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "08-registration-form",
        );

        // 10. Configure landing-page builder
        await setup.configureLandingPageStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "09-landing-page",
        );

        // 11. Complete event review
        await setup.completeFinalReviewStep(eventId);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "10-review-completed",
        );

        // 12. Publish event
        const slug = await setup.publishEventStep();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "11-event-published",
        );

        // 13. Open the public event page
        await publicEvent.goto(slug);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "12-public-event",
        );

        // 14. Register a participant
        await publicEvent.openRegistrationDialog();
        const registrationCode = await publicEvent.submitRegistration(data);
        expect(registrationCode).toBeTruthy();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "13-participant-registered",
        );

        // 15. Verify the participant in the organization dashboard
        await participants.goto(eventId);
        await participants.searchByText(data.participant.email);
        await participants.openParticipantDetails(data.participant.name);
        await expect(page.getByText(data.participant.company)).toBeVisible();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "14-participant-verified",
        );

        // 16. Organization profile view + update (restore afterward)
        await profile.openFromAccountMenu();
        const originalProfile = await profile.readFormValues();
        await profile.expectAccountSummary({
          name: originalProfile.name,
          email: originalProfile.email,
          phone: originalProfile.phone,
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "15-org-profile",
        );
        const updatedPhone = "+91 90000 33344";
        const updatedDescription = `E2E complete-demo profile ${data.runId}`;
        await profile.updateProfile({
          phone: updatedPhone,
          description: updatedDescription,
        });
        await profile.expectAccountSummary({
          name: originalProfile.name,
          email: originalProfile.email,
          phone: updatedPhone,
        });
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "16-org-profile-updated",
        );
        await profile.updateProfile({
          phone: originalProfile.phone,
          description: originalProfile.description,
        });

        // 17 & 18. Logout and login as ADMIN
        await auth.logoutFromSidebar();
        await auth.gotoLogin();
        await auth.login(env.adminAccount.email, env.adminAccount.password);

        // 19. Verify admin overview
        await admin.expectOverviewLoaded();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "17-admin-overview",
        );

        // 20. Organizations list + access toggle
        await admin.openOrganizations();
        await admin.expectOrganizationListed(env.orgAccount.email);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "18-admin-organizations",
        );
        await admin.setOrganizationAccess(env.orgAccount.email, false);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "19-organization-deactivated",
        );
        await admin.setOrganizationAccess(env.orgAccount.email, true);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "20-organization-reactivated",
        );

        // 21. Events list via sidebar, then take down the published event
        await admin.openEventsFromSidebar();
        await admin.expectEventListed(data.eventName);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "21-admin-events",
        );
        await admin.takeDownEvent(data.eventName);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "22-event-taken-down",
        );
      },
    );
  });
});
