import { test, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { cleanupLocalTestRecords } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { buildTestEventData } from "../support/test-data";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { EventSetupPage } from "../support/pages/event-setup.page";

const env = loadTestEnv();
const createdEventPrefixes: string[] = [];

test.describe("Event Management & Publishing Module", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ eventNamePrefixes: createdEventPrefixes });
  });

  test("creates, publishes, cancels, and deletes an event with no registrations", async ({
    browser,
  }, testInfo) => {
    test.skip(
      !env.orgAccount.password,
      "DEMO_ORG_PASSWORD / TEST_ORG_PASSWORD is required",
    );

    const data = buildTestEventData("E2E-Event");
    createdEventPrefixes.push(data.eventName);

    await withRecordedModuleSession(
      browser,
      testInfo,
      "event-management.webm",
      "event-management",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const dashboard = new DashboardPage(page);
        const setup = new EventSetupPage(page);

        await auth.gotoLogin();
        await auth.login(env.orgAccount.email, env.orgAccount.password);
        await dashboard.openCreateEventFromDashboard();
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "01-create-event-form",
        );

        const eventId = await setup.createEvent(data);
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "02-event-created-media",
        );

        await setup.saveMediaStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "03-tickets-step",
        );

        await setup.configureTicketsStep(eventId, data);
        await setup.configureRegistrationFormStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "04-landing-builder",
        );

        await setup.configureLandingPageStep(eventId, data);
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "05-final-review",
        );

        await setup.completeFinalReviewStep(eventId);
        const slug = await setup.publishEventStep();
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "06-event-published",
        );

        await page.goto(`/event/${encodeURIComponent(slug)}`);
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "07-public-event-live",
        );

        // Cancel then delete while there are no registrations.
        await page.goto(`/dashboard/events/${eventId}/settings`);
        await setup.cancelEventStep();
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "08-event-cancelled",
        );
        await setup.deleteEventStep();
        await captureStepScreenshot(
          page,
          testInfo,
          "event-management",
          "09-event-deleted",
        );
      },
    );
  });
});
