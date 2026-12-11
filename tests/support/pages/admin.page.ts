import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";

/** Page Object for the Platform Administration dashboard, organizations, and events. */
export class AdminPage {
  constructor(private readonly page: Page) {}

  async expectOverviewLoaded() {
    // "Gatherly overview" is rendered by CardTitle, which is a <div>, not a
    // heading element — match it by text like the other card titles below.
    await expect(
      this.page.getByText(/gatherly overview/i),
    ).toBeVisible({ timeout: 20_000 });
    await expect(
      this.page.getByText(/platform registration trend/i),
    ).toBeVisible();
    await expect(this.page.getByText(/event status breakdown/i)).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async openOrganizations() {
    await this.page
      .getByRole("link", { name: /manage organizations/i })
      .click();
    await this.page.waitForURL(/\/dashboard\/admin\/organizations/u, {
      timeout: 20_000,
    });
    await expect(this.page.getByText(/organization accounts/i)).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async openEvents() {
    await this.page.goto("/dashboard/admin/events");
    await expect(this.page.getByText(/platform events/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterNavigation(this.page);
  }
}
