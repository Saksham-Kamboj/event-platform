import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";

/** Page Object for authentication, registration, password reset, and logout flows. */
export class AuthPage {
  constructor(private readonly page: Page) {}

  async gotoLogin() {
    await this.page.goto("/login");
    await expect(
      this.page.getByRole("heading", { name: /welcome back/i }),
    ).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async login(email: string, password: string) {
    await this.page.getByLabel(/work email/i).fill(email);
    await this.page.getByLabel(/^password/i).fill(password);
    await demoPauses.afterFormFill(this.page);

    await this.page.getByRole("button", { name: /^sign in$/i }).click();
    await this.page.waitForURL(/\/dashboard/u, { timeout: 30_000 });
    await demoPauses.afterFormSubmit(this.page);
  }

  async gotoRegister() {
    await this.page.goto("/register");
    await expect(
      this.page.getByRole("heading", { name: /create your organization/i }),
    ).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async registerOrganization(input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    description: string;
  }) {
    await this.page.getByLabel(/organization name/i).fill(input.name);
    await this.page.getByLabel(/work email/i).fill(input.email);
    await this.page.getByLabel(/phone number/i).fill(input.phone);
    await this.page.getByLabel(/^password/i).fill(input.password);
    await this.page.getByLabel(/description/i).fill(input.description);
    await demoPauses.afterFormFill(this.page);

    await this.page.getByRole("button", { name: /create account/i }).click();
    await this.page.waitForURL(/\/login\?created=1/u, { timeout: 30_000 });
    await demoPauses.afterSuccess(this.page);
  }

  async gotoForgotPassword() {
    await this.page.goto("/forgot-password");
    await expect(
      this.page.getByRole("heading", { name: /reset your password/i }),
    ).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async submitForgotPassword(email: string) {
    await this.page.getByLabel(/email/i).fill(email);
    await demoPauses.afterFormFill(this.page);

    await this.page.getByRole("button", { name: /send reset link/i }).click();
    await expect(
      this.page.getByRole("heading", { name: /check your inbox/i }),
    ).toBeVisible({ timeout: 20_000 });
    await demoPauses.afterSuccess(this.page);
  }

  async logoutFromSidebar() {
    const accountMenuButton = this.page
      .locator('[data-sidebar="footer"]')
      .getByRole("button")
      .first();
    await accountMenuButton.click();
    await demoPauses.afterClick(this.page);

    await this.page.getByRole("menuitem", { name: /log out/i }).click();
    await this.page.waitForURL(/\/(\?.*)?$/u, { timeout: 20_000 });
    await demoPauses.afterNavigation(this.page);
  }
}
