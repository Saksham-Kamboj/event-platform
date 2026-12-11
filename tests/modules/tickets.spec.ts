import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { loadTestEnv } from "../support/env";
import { cleanupLocalTestRecords } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";
import { buildTestEventData } from "../support/test-data";
import { AuthPage } from "../support/pages/auth.page";
import { DashboardPage } from "../support/pages/dashboard.page";
import { EventSetupPage } from "../support/pages/event-setup.page";

const env = loadTestEnv();
const createdEventPrefixes: string[] = [];

test.describe("Ticket Management Module", () => {
  test.afterAll(async () => {
    await cleanupLocalTestRecords({ eventNamePrefixes: createdEventPrefixes });
  });

  test("configures event capacity and adds/saves ticket categories", async ({
    browser,
  }, testInfo) => {
    test.skip(
      !env.orgAccount.password,
      "DEMO_ORG_PASSWORD / TEST_ORG_PASSWORD is required",
    );

    const data = buildTestEventData("E2E-Ticket");
    createdEventPrefixes.push(data.eventName);

    await withRecordedModuleSession(
      browser,
      testInfo,
      "ticket-management.webm",
      "ticket-management",
      async ({ page }) => {
        const auth = new AuthPage(page);
        const dashboard = new DashboardPage(page);
        const setup = new EventSetupPage(page);

        await auth.gotoLogin();
        await auth.login(env.orgAccount.email, env.orgAccount.password);
        await dashboard.openCreateEventFromDashboard();

        const eventId = await setup.createEvent(data);
        await setup.saveMediaStep(eventId, data);
        await setup.configureTicketsStep(eventId, data);

        await page.goto(`/dashboard/events/${eventId}/tickets`);
        await expect(page.getByText(data.ticketName)).toBeVisible();
        await expect(page.getByText(/140 of 150 allocated/i)).toBeVisible();
        await captureStepScreenshot(
          page,
          testInfo,
          "ticket-management",
          "01-tickets-configured",
        );
      },
    );
  });
});
