import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { cleanupLocalTestRecords } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { buildTestEventData } from "../support/test-data";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { EventSetupPage } from "../support/pages/event-setup.page";
import { ParticipantsPage } from "../support/pages/participants.page";
import { PublicEventPage } from "../support/pages/public-event.page";

const env = loadTestEnv();
const createdEventPrefixes: string[] = [];

test.describe("Participant Registration & Management Module", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ eventNamePrefixes: createdEventPrefixes });
  });

  test("registers a participant on a public event and verifies them in the dashboard", async ({
    browser,
  }, testInfo) => {
    test.skip(
      !env.orgAccount.password,
      "DEMO_ORG_PASSWORD / TEST_ORG_PASSWORD is required",
    );

    const data = buildTestEventData("E2E-Participant");
    createdEventPrefixes.push(data.eventName);

    await withRecordedModuleSession(
      browser,
      testInfo,
      "participant-registration.webm",
      "participant-registration",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const dashboard = new DashboardPage(page);
        const setup = new EventSetupPage(page);
        const publicEvent = new PublicEventPage(page);
        const participants = new ParticipantsPage(page);

        await auth.gotoLogin();
        await auth.login(env.orgAccount.email, env.orgAccount.password);
        await dashboard.openCreateEventFromDashboard();

        const eventId = await setup.createEvent(data);
        await setup.saveMediaStep(eventId, data);
        await setup.configureTicketsStep(eventId, data);
        await setup.configureRegistrationFormStep(eventId, data);
        await setup.configureLandingPageStep(eventId, data);
        await setup.completeFinalReviewStep(eventId);
        const slug = await setup.publishEventStep();

        await publicEvent.goto(slug);
        await captureStepScreenshot(
          page,
          testInfo,
          "participant-registration",
          "01-public-event",
        );

        await publicEvent.openRegistrationDialog();
        const code = await publicEvent.submitRegistration(data);
        expect(code).toBeTruthy();
        await captureStepScreenshot(
          page,
          testInfo,
          "participant-registration",
          "02-registration-confirmed-qr",
        );

        await participants.goto(eventId);
        await participants.searchByText(data.participant.email);
        await captureStepScreenshot(
          page,
          testInfo,
          "participant-registration",
          "03-participants-search-results",
        );

        await participants.openParticipantDetails(data.participant.name);
        await expect(page.getByText(data.participant.company)).toBeVisible();
        await captureStepScreenshot(
          page,
          testInfo,
          "participant-registration",
          "04-participant-details",
        );
      },
    );
  });
});
