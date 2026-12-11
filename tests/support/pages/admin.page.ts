import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";

/** Page Object for the Platform Administration dashboard, organizations, and events. */
export class AdminPage {
  constructor(private readonly page: Page) {}

  private rowFor(text: string) {
    return this.page.locator("tr", { hasText: text }).first();
  }

  private async openRowActions(rowText: string) {
    const row = this.rowFor(rowText);
    await expect(row).toBeVisible({ timeout: 20_000 });
    await row.getByRole("button", { name: /open row actions/i }).click();
    await demoPauses.afterClick(this.page);
  }

  private async acceptNextDialog() {
    this.page.once("dialog", (dialog) => {
      void dialog.accept();
    });
  }

  async expectOverviewLoaded() {
    // "Gatherly overview" is rendered by CardTitle, which is a <div>, not a
    // heading element — match it by text like the other card titles below.
    await expect(this.page.getByText(/gatherly overview/i)).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      this.page.getByText(/platform registration trend/i),
    ).toBeVisible();
    await expect(this.page.getByText(/event status breakdown/i)).toBeVisible();
    await expect(
      this.page.getByRole("link", { name: /manage organizations/i }),
    ).toBeVisible();
    await expect(
      this.page.getByRole("link", { name: /review events/i }),
    ).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  private sidebarLink(name: RegExp) {
    return this.page
      .locator('[data-sidebar="sidebar"]')
      .getByRole("link", { name });
  }

  async openOverviewFromSidebar() {
    await this.sidebarLink(/^overview$/i).click();
    await this.page.waitForURL(/\/dashboard\/admin\/?$/u, { timeout: 20_000 });
    await this.expectOverviewLoaded();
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

  async openOrganizationsFromSidebar() {
    await this.sidebarLink(/^organizations$/i).click();
    await this.page.waitForURL(/\/dashboard\/admin\/organizations/u, {
      timeout: 20_000,
    });
    await expect(this.page.getByText(/organization accounts/i)).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async openEvents() {
    await this.page.getByRole("link", { name: /review events/i }).click();
    await this.page.waitForURL(/\/dashboard\/admin\/events/u, {
      timeout: 20_000,
    });
    await expect(this.page.getByText(/platform events/i)).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async openEventsFromSidebar() {
    await this.sidebarLink(/^events$/i).click();
    await this.page.waitForURL(/\/dashboard\/admin\/events/u, {
      timeout: 20_000,
    });
    await expect(this.page.getByText(/platform events/i)).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async expectOrganizationListed(orgEmail: string) {
    await expect(this.rowFor(orgEmail)).toBeVisible({ timeout: 20_000 });
  }

  async setOrganizationAccess(orgEmail: string, activate: boolean) {
    await this.openRowActions(orgEmail);
    const menuItem = this.page.getByRole("menuitem", {
      name: activate ? /activate access/i : /deactivate access/i,
    });
    await expect(menuItem).toBeVisible();
    await menuItem.click();
    await demoPauses.afterFormSubmit(this.page);

    const expectedStatus = activate ? /^active$/i : /^inactive$/i;
    await expect(async () => {
      await this.page.reload();
      await expect(this.page.getByText(/organization accounts/i)).toBeVisible({
        timeout: 10_000,
      });
      await expect(this.rowFor(orgEmail).getByText(expectedStatus)).toBeVisible(
        { timeout: 5_000 },
      );
    }).toPass({ timeout: 30_000 });
    await demoPauses.afterSuccess(this.page);
  }

  async expectEventListed(eventName: string) {
    await expect(this.rowFor(eventName)).toBeVisible({ timeout: 20_000 });
  }

  async takeDownEvent(eventName: string) {
    await this.openRowActions(eventName);
    await this.acceptNextDialog();
    await this.page.getByRole("menuitem", { name: /^take down$/i }).click();
    await expect(this.page.getByText(/event taken down/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await expect(async () => {
      await this.page.reload();
      await expect(this.page.getByText(/platform events/i)).toBeVisible({
        timeout: 10_000,
      });
      await expect(
        this.rowFor(eventName).getByText(/^cancelled$/i),
      ).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 30_000 });
    await demoPauses.afterNavigation(this.page);
  }

  async deleteCancelledEvent(eventName: string) {
    await this.openRowActions(eventName);
    await this.acceptNextDialog();
    await this.page.getByRole("menuitem", { name: /^delete event$/i }).click();
    await expect(this.page.getByText(/event deleted/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await expect(async () => {
      await this.page.reload();
      await expect(this.page.getByText(/platform events/i)).toBeVisible({
        timeout: 10_000,
      });
      await expect(this.page.getByText(eventName)).toHaveCount(0);
    }).toPass({ timeout: 30_000 });
    await demoPauses.afterNavigation(this.page);
  }
}
