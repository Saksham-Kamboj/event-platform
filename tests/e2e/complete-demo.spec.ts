import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { cleanupLocalTestRecords, demoPauses } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { buildTestEventData } from "../support/test-data";
import { AdminPage } from "../support/pages/admin.page";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { EventSetupPage } from "../support/pages/event-setup.page";
import { ParticipantsPage } from "../support/pages/participants.page";
import { PublicEventPage } from "../support/pages/public-event.page";

const env = loadTestEnv();
const createdEventPrefixes: string[] = [];

test.describe("Complete Continuous E2E Demo", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ eventNamePrefixes: createdEventPrefixes });
  });

  test("records the entire Gatherly user journey in one continuous video", async ({
    browser,
  }, testInfo) => {
    test.skip(
      !env.orgAccount.password || !env.adminAccount.password,
      "DEMO_ORG_PASSWORD and ADMIN_PASSWORD are required for the complete E2E demo",
    );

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
        const admin = new AdminPage(page);

        // 1. Public Homepage
        await page.goto("/");
        await expect(
          page.getByRole("heading", { name: /bring your next big event/i }),
        ).toBeVisible();
        await demoPauses.afterNavigation(page);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "01-homepage-loaded",
        );

        // 2. Organization Login
        await auth.gotoLogin();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "02-login-page-opened",
        );
        await auth.login(env.orgAccount.email, env.orgAccount.password);
        await dashboard.expectOrgOverviewLoaded();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "03-org-dashboard-loaded",
        );
        await demoPauses.beforeNextModule(page);

        // 3. Events List -> Create Event
        await dashboard.openEventsList();
        await dashboard.openCreateEventFromDashboard();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "04-event-creation-opened",
        );

        // 4. Event Details Submission
        const eventId = await setup.createEvent(data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "05-event-details-submitted",
        );

        // 5. Event Media & Registration Window
        await setup.saveMediaStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "06-event-media-saved",
        );

        // 6. Ticket Configuration
        await setup.configureTicketsStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "07-tickets-configured",
        );

        // 7. Dynamic Registration Form Builder
        await setup.configureRegistrationFormStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "08-registration-form-configured",
        );

        // 8. Landing Page Builder
        await setup.configureLandingPageStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "09-landing-page-configured",
        );

        // 9. Final Review & Publish
        await setup.completeFinalReviewStep(eventId);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "10-final-review-completed",
        );

        const slug = await setup.publishEventStep();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "11-event-published",
        );
        await demoPauses.beforeNextModule(page);

        // 10. Public Event Page & Participant Registration
        await publicEvent.goto(slug);
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "12-public-event-opened",
        );

        await publicEvent.openRegistrationDialog();
        const registrationCode = await publicEvent.submitRegistration(data);
        expect(registrationCode).toBeTruthy();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "13-participant-registered",
        );
        await demoPauses.beforeNextModule(page);

        // 11. Participant Verification in Organization Workspace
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

        // 12. Logout & Platform Admin Verification
        await auth.logoutFromSidebar();
        await auth.gotoLogin();
        await auth.login(env.adminAccount.email, env.adminAccount.password);
        await admin.expectOverviewLoaded();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "15-admin-overview-verified",
        );
        await admin.openEvents();
        await expect(page.getByText(data.eventName)).toBeVisible();
        await captureStepScreenshot(
          page,
          testInfo,
          "complete-demo",
          "16-final-admin-event-verification",
        );
      },
    );
  });
});
