import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";
import type { TestEventScenarioData } from "../test-data";

/** Page Object for the public event landing page and registration submission flow. */
export class PublicEventPage {
  constructor(private readonly page: Page) {}

  async goto(slug: string) {
    await this.page.goto(`/event/${encodeURIComponent(slug)}`);
    await expect(
      this.page.getByRole("button", { name: /register for free/i }).first(),
    ).toBeVisible({ timeout: 20_000 });
    await demoPauses.afterNavigation(this.page);
  }

  async openRegistrationDialog() {
    await this.page
      .getByRole("button", { name: /register for free/i })
      .first()
      .click();
    await expect(this.page.getByRole("dialog")).toBeVisible();
    await demoPauses.afterClick(this.page);
  }

  async submitRegistration(data: TestEventScenarioData): Promise<string> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByLabel(/full name/i).fill(data.participant.name);
    await dialog.getByLabel(/email address/i).fill(data.participant.email);
    await dialog.getByLabel(/phone number/i).fill(data.participant.phone);

    const customInput = dialog.getByLabel(
      new RegExp(data.customFieldLabel, "i"),
    );
    if (await customInput.count()) {
      await customInput.fill(data.participant.company);
    }
    await demoPauses.afterFormFill(this.page);

    await dialog
      .getByRole("button", { name: /complete registration/i })
      .click();
    await this.page.waitForURL(/\/event\/[^/]+\/success\/[^/]+$/u, {
      timeout: 30_000,
    });
    await expect(
      this.page.getByText(/registration confirmed/i),
    ).toBeVisible();
    await demoPauses.afterSuccess(this.page);

    const codeMatch = /\/success\/([^/?#]+)$/u.exec(this.page.url());
    return codeMatch?.[1] ?? "";
  }
}
