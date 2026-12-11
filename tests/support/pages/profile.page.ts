import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";

export type ProfileFormValues = {
  name: string;
  email: string;
  phone: string;
  description: string;
};

/** Page Object for the shared ORG/ADMIN profile view and update workspace. */
export class ProfilePage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/dashboard/profile");
    await this.expectLoaded();
  }

  async openFromAccountMenu() {
    const accountMenuButton = this.page
      .locator('[data-sidebar="footer"]')
      .getByRole("button")
      .first();
    await accountMenuButton.click();
    await demoPauses.afterClick(this.page);

    await this.page.getByRole("menuitem", { name: /^profile$/i }).click();
    await this.page.waitForURL(/\/dashboard\/profile\/?$/u, {
      timeout: 20_000,
    });
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(
      this.page.getByRole("heading", { name: /your profile/i }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(this.page.getByText(/^account$/i).first()).toBeVisible();
    await expect(this.page.getByText(/edit profile/i).first()).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }

  async readFormValues(): Promise<ProfileFormValues> {
    return {
      name: await this.page.locator("#profile-name").inputValue(),
      email: await this.page.locator("#profile-email").inputValue(),
      phone: await this.page.locator("#profile-phone").inputValue(),
      description: await this.page.locator("#profile-description").inputValue(),
    };
  }

  async expectAccountSummary(values: {
    name: string;
    email: string;
    phone?: string;
  }) {
    await expect(this.page.getByText(values.name).first()).toBeVisible();
    await expect(this.page.getByText(values.email).first()).toBeVisible();
    if (values.phone) {
      await expect(this.page.getByText(values.phone).first()).toBeVisible();
    }
  }

  async updateProfile(fields: Partial<ProfileFormValues>) {
    if (fields.name !== undefined) {
      await this.page.locator("#profile-name").fill(fields.name);
    }
    if (fields.email !== undefined) {
      await this.page.locator("#profile-email").fill(fields.email);
    }
    if (fields.phone !== undefined) {
      await this.page.locator("#profile-phone").fill(fields.phone);
    }
    if (fields.description !== undefined) {
      await this.page.locator("#profile-description").fill(fields.description);
    }
    await demoPauses.afterFormFill(this.page);

    await this.page.getByRole("button", { name: /save changes/i }).click();
    await expect(this.page.getByText(/profile updated/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await expect(async () => {
      await this.page.reload();
      await this.expectLoaded();
      if (fields.name !== undefined) {
        await expect(this.page.locator("#profile-name")).toHaveValue(
          fields.name,
        );
      }
      if (fields.email !== undefined) {
        await expect(this.page.locator("#profile-email")).toHaveValue(
          fields.email,
        );
      }
      if (fields.phone !== undefined) {
        await expect(this.page.locator("#profile-phone")).toHaveValue(
          fields.phone,
        );
      }
      if (fields.description !== undefined) {
        await expect(this.page.locator("#profile-description")).toHaveValue(
          fields.description,
        );
      }
    }).toPass({ timeout: 30_000 });
  }
}
