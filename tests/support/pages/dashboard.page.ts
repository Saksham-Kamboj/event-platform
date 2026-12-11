import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";

/** Page Object for the organization dashboard, events list, and profile workspace. */
export class DashboardPage {
  constructor(private readonly page: Page) {}

  async expectOrgOverviewLoaded() {
    await expect(
      this.page.getByRole("heading", { name: /good to see you/i }),
    ).toBeVisible({ timeout: 20_000 });
    await demoPauses.afterNavigation(this.page);
  }

  async openEventsList() {
    await this.page
      .locator('[data-sidebar="sidebar"]')
      .getByRole("link", { name: /^events$/i })
      .click();
    await this.page.waitForURL(/\/dashboard\/events$/u, { timeout: 20_000 });
    await expect(
      this.page.getByRole("heading", { name: /^events$/i }),
    ).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async openCreateEventFromDashboard() {
    await this.page
      .getByRole("link", { name: /create event/i })
      .first()
      .click();
    await this.page.waitForURL(/\/dashboard\/events\/new$/u, {
      timeout: 20_000,
    });
    await expect(
      this.page.getByRole("heading", { name: /create a new event/i }),
    ).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async openProfile() {
    await this.page.goto("/dashboard/profile");
    await expect(
      this.page.getByRole("heading", { name: /your profile/i }),
    ).toBeVisible({ timeout: 20_000 });
    await demoPauses.afterNavigation(this.page);
  }

  async requestProfilePasswordReset() {
    await this.page
      .getByRole("button", { name: /send password reset link/i })
      .click();
    await expect(
      this.page.getByText(/password reset instructions have been sent/i),
    ).toBeVisible({ timeout: 20_000 });
    await demoPauses.afterSuccess(this.page);
  }
}
