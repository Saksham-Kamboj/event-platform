import { test, expect, withRecordedModuleSession } from "../support/fixtures";
import { demoPauses } from "../support/helpers";
import { captureStepScreenshot } from "../support/screenshots";

test.describe("Public Website Module", () => {
  test("displays public homepage, navigation, and published events", async ({
    browser,
  }, testInfo) => {
    await withRecordedModuleSession(
      browser,
      testInfo,
      "public-website.webm",
      "public-website",
      async ({ page }) => {
        await page.goto("/");
        await expect(
          page.getByRole("heading", { name: /bring your next big event/i }),
        ).toBeVisible();
        await expect(
          page.getByRole("heading", { name: /published events/i }),
        ).toBeVisible({ timeout: 20_000 });
        await demoPauses.afterNavigation(page);
        await captureStepScreenshot(
          page,
          testInfo,
          "public-website",
          "01-homepage-loaded",
        );

        const firstEventLink = page
          .locator('a[href^="/event/"]')
          .first();
        if (await firstEventLink.count()) {
          await firstEventLink.click();
          await page.waitForURL(/\/event\/[^/]+$/u, { timeout: 20_000 });
          await expect(
            page.getByRole("button", { name: /register for free/i }).first(),
          ).toBeVisible({ timeout: 20_000 });
          await demoPauses.afterNavigation(page);
          await captureStepScreenshot(
            page,
            testInfo,
            "public-website",
            "02-public-event-page",
          );
        }

        await page.goto("/login");
        await expect(
          page.getByRole("heading", { name: /welcome back/i }),
        ).toBeVisible();
        await demoPauses.afterNavigation(page);
        await captureStepScreenshot(
          page,
          testInfo,
          "public-website",
          "03-login-entry",
        );
      },
    );
  });
});
