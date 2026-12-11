import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";

/** Page Object for event participant listing, search, details, and CSV export. */
export class ParticipantsPage {
  constructor(private readonly page: Page) {}

  async goto(eventId: string) {
    await this.page.goto(`/dashboard/events/${eventId}/participants`);
    await expect(
      this.page.getByRole("heading", { name: /^participants$/i }),
    ).toBeVisible({ timeout: 20_000 });
    await demoPauses.afterNavigation(this.page);
  }

  async searchByText(query: string) {
    const searchInput = this.page.getByPlaceholder(/search participants/i);
    await searchInput.fill(query);
    await demoPauses.afterFormFill(this.page);
    await this.page.waitForURL(
      (url) => url.searchParams.get("q") === query,
      { timeout: 15_000 },
    );
    await demoPauses.afterFormSubmit(this.page);
  }

  async openParticipantDetails(participantName: string) {
    await expect(this.page.getByText(participantName).first()).toBeVisible();
    const row = this.page.locator("tr", { hasText: participantName }).first();
    await row.getByRole("button", { name: /actions/i }).click();
    await demoPauses.afterClick(this.page);

    await this.page.getByRole("menuitem", { name: /view details/i }).click();
    await this.page.waitForURL(/\/participants\/[^/]+$/u, { timeout: 20_000 });
    await expect(
      this.page.getByRole("heading", { name: /participant details/i }),
    ).toBeVisible();
    await demoPauses.afterNavigation(this.page);
  }
}
