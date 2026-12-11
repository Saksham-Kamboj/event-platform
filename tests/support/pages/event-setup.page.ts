import { expect, type Page } from "@playwright/test";
import { demoPauses } from "../helpers";
import type { TestEventScenarioData } from "../test-data";

/** Page Object for the 7-step Event Setup & Publishing workspace. */
export class EventSetupPage {
  constructor(private readonly page: Page) {}

  private async pickDropdownOption(triggerId: string, optionName: string) {
    await this.page.locator(`#${triggerId}`).click();
    await demoPauses.afterClick(this.page);
    await this.page
      .getByRole("menuitem", { name: optionName, exact: true })
      .click();
    await demoPauses.afterClick(this.page);
  }

  private async fillIstTime(
    inputId: string,
    timeValue: string,
    period: "AM" | "PM",
  ) {
    const timeInput = this.page.locator(`#${inputId}`);
    await timeInput.fill(timeValue);
    const group = timeInput.locator("..");
    const meridiemTrigger = group.getByRole("button", { name: "AM or PM" });
    const current = (await meridiemTrigger.innerText()).trim();
    if (current !== period) {
      await meridiemTrigger.click();
      await this.page
        .getByRole("menuitem", { name: period, exact: true })
        .click();
    }
  }

  private async fillIstDateTime(
    dateInputId: string,
    dateValue: string,
    timeValue: string,
    period: "AM" | "PM",
  ) {
    const dateInput = this.page.locator(`#${dateInputId}`);
    await dateInput.fill(dateValue);
    await dateInput.press("Escape");
    const group = dateInput.locator("../..");
    await group.getByLabel("Time (hh:mm)").fill(timeValue);
    const meridiemTrigger = group.getByRole("button", { name: "AM or PM" });
    const current = (await meridiemTrigger.innerText()).trim();
    if (current !== period) {
      await meridiemTrigger.click();
      await this.page
        .getByRole("menuitem", { name: period, exact: true })
        .click();
    }
  }

  /** Step 1: Create event on /dashboard/events/new and return the generated eventId. */
  async createEvent(data: TestEventScenarioData): Promise<string> {
    await this.page.locator("#event-name").fill(data.eventName);
    await this.pickDropdownOption("event-category", data.category);
    await this.page.locator("#event-description").fill(data.description);
    await this.page.locator("#event-date").fill(data.eventDate);
    await this.fillIstTime("event-start", data.startTime, data.startPeriod);
    await this.fillIstTime("event-end", data.endTime, data.endPeriod);
    await demoPauses.afterFormFill(this.page);

    await this.page
      .getByRole("button", { name: /continue to media/i })
      .click();
    await this.page.waitForURL(/\/dashboard\/events\/[^/]+\/media$/u, {
      timeout: 30_000,
    });
    await demoPauses.afterSuccess(this.page);

    const match = /\/dashboard\/events\/([^/]+)\/media$/u.exec(this.page.url());
    if (!match?.[1]) {
      throw new Error(`Could not extract eventId from URL: ${this.page.url()}`);
    }
    return match[1];
  }

  /** Step 2: Configure capacity, registration window, and promo video on /media. */
  async saveMediaStep(eventId: string, data: TestEventScenarioData) {
    await expect(
      this.page.getByRole("heading", { name: /event media/i }),
    ).toBeVisible();
    await this.page.locator("#event-max").fill(data.maxRegistrations);
    await this.fillIstDateTime(
      "registration-start",
      data.regStartDate,
      data.regStartTime,
      data.regStartPeriod,
    );
    await this.fillIstDateTime(
      "registration-end",
      data.regEndDate,
      data.regEndTime,
      data.regEndPeriod,
    );
    await this.page.locator("#promotional-video-url").fill(data.promoVideoUrl);
    await demoPauses.afterFormFill(this.page);

    await this.page.getByRole("button", { name: /save media/i }).click();
    await expect(this.page.getByText(/event media saved/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await this.page.getByRole("link", { name: /continue to tickets/i }).click();
    await this.page.waitForURL(
      new RegExp(`/dashboard/events/${eventId}/tickets$`, "u"),
    );
    await demoPauses.afterNavigation(this.page);
  }

  /** Step 3: Add a ticket category and save on /tickets. */
  async configureTicketsStep(eventId: string, data: TestEventScenarioData) {
    await expect(
      this.page.getByRole("heading", { name: /ticket categories/i }),
    ).toBeVisible();

    await this.page
      .getByRole("button", { name: /add ticket category/i })
      .click();
    await demoPauses.afterClick(this.page);

    const dialog = this.page.getByRole("dialog");
    await dialog.getByLabel(/category name/i).fill(data.ticketName);
    await dialog.getByLabel(/ticket quantity/i).fill(data.ticketQuantity);
    await dialog.getByLabel(/description/i).fill(data.ticketDescription);
    await demoPauses.afterFormFill(this.page);

    await dialog.getByRole("button", { name: /add category/i }).click();
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(this.page.getByText(data.ticketName)).toBeVisible();
    await demoPauses.afterSuccess(this.page);

    await this.page.getByRole("button", { name: /save tickets/i }).click();
    await expect(this.page.getByText(/tickets saved/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await this.page
      .getByRole("link", { name: /continue to registration form/i })
      .click();
    await this.page.waitForURL(
      new RegExp(`/dashboard/events/${eventId}/form$`, "u"),
    );
    await demoPauses.afterNavigation(this.page);
  }

  /** Step 4: Add a custom attendee field and save on /form. */
  async configureRegistrationFormStep(
    eventId: string,
    data: TestEventScenarioData,
  ) {
    await expect(
      this.page.getByRole("heading", { name: /registration form/i }),
    ).toBeVisible();

    await this.page
      .getByRole("button", { name: /add attendee field/i })
      .click();
    await demoPauses.afterClick(this.page);

    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: /add field/i }).click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    await demoPauses.afterClick(this.page);

    const customLabelInput = this.page
      .locator('input[value="New question"]')
      .last();
    await customLabelInput.fill(data.customFieldLabel);
    await demoPauses.afterFormFill(this.page);

    await this.page
      .getByRole("button", { name: /save registration form/i })
      .click();
    await expect(this.page.getByText(/registration form saved/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await this.page
      .getByRole("link", { name: /continue to landing page/i })
      .click();
    await this.page.waitForURL(
      new RegExp(`/dashboard/events/${eventId}/builder$`, "u"),
    );
    await demoPauses.afterNavigation(this.page);
  }

  /** Step 5: Configure appearance and venue details, and save on /builder. */
  async configureLandingPageStep(eventId: string, data: TestEventScenarioData) {
    await expect(
      this.page.getByRole("heading", { name: /landing page builder/i }),
    ).toBeVisible();

    await this.pickDropdownOption("landing-template", "Editorial");

    const sectionTextarea = this.page
      .locator('textarea[id^="section-"][id$="-content"]')
      .last();
    if (await sectionTextarea.count()) {
      await sectionTextarea.fill(data.venueDetails);
    }
    const mapInput = this.page.locator('input[id^="section-"][id$="-map"]');
    if (await mapInput.count()) {
      await mapInput.fill(data.venueMapUrl);
    }
    await demoPauses.afterFormFill(this.page);

    await this.page.getByRole("button", { name: /save landing page/i }).click();
    await expect(this.page.getByText(/landing page saved/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await this.page.getByRole("link", { name: /continue to review/i }).click();
    await this.page.waitForURL(
      new RegExp(`/dashboard/events/${eventId}/review$`, "u"),
    );
    await demoPauses.afterNavigation(this.page);
  }

  /** Step 6: Mark setup review complete on /review and advance to /settings. */
  async completeFinalReviewStep(eventId: string) {
    await expect(
      this.page.getByRole("heading", { name: /final review/i }),
    ).toBeVisible();

    const markCompleteBtn = this.page.getByRole("button", {
      name: /mark review complete|confirm review|complete review/i,
    });
    await markCompleteBtn.click();
    await expect(
      this.page.getByText(/event setup review completed/i),
    ).toBeVisible({ timeout: 20_000 });
    await demoPauses.afterSuccess(this.page);

    await this.page.getByRole("link", { name: /continue to publish/i }).click();
    await this.page.waitForURL(
      new RegExp(`/dashboard/events/${eventId}/settings$`, "u"),
    );
    await demoPauses.afterNavigation(this.page);
  }

  /** Step 7: Publish the event on /settings and return its public slug. */
  async publishEventStep(): Promise<string> {
    await expect(
      this.page.getByRole("heading", { name: /event settings/i }),
    ).toBeVisible();

    await this.page.getByRole("button", { name: /^publish event$/i }).click();
    await expect(this.page.getByText(/event is now live/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    const openPublicLink = this.page.getByRole("link", {
      name: /open page/i,
    });
    const href = await openPublicLink.getAttribute("href");
    if (!href) {
      throw new Error("Could not find Open public page href after publishing");
    }
    const slugMatch = /\/event\/([^/?#]+)/u.exec(href);
    if (!slugMatch?.[1]) {
      throw new Error(`Could not extract slug from href: ${href}`);
    }
    return decodeURIComponent(slugMatch[1]);
  }

  /** Cancels a published/closed event from /settings. */
  async cancelEventStep() {
    await expect(
      this.page.getByRole("heading", { name: /event settings/i }),
    ).toBeVisible();

    await this.page.getByRole("button", { name: /^cancel event$/i }).click();
    const dialog = this.page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /^cancel event$/i }).click();
    await expect(this.page.getByText(/event cancelled/i)).toBeVisible({
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);

    await expect(async () => {
      await this.page.reload();
      await expect(
        this.page.getByRole("heading", { name: /event settings/i }),
      ).toBeVisible({ timeout: 10_000 });
      await expect(
        this.page.getByRole("button", { name: /^delete event$/i }),
      ).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 30_000 });
  }

  /** Deletes a draft/cancelled event with no registrations from /settings. */
  async deleteEventStep() {
    await expect(
      this.page.getByRole("button", { name: /^delete event$/i }),
    ).toBeVisible({ timeout: 20_000 });

    this.page.once("dialog", (dialog) => {
      void dialog.accept();
    });
    await this.page.getByRole("button", { name: /^delete event$/i }).click();
    await expect(this.page.getByText(/event deleted/i)).toBeVisible({
      timeout: 20_000,
    });
    await this.page.waitForURL(/\/dashboard\/events\/?$/u, {
      timeout: 20_000,
    });
    await demoPauses.afterSuccess(this.page);
  }
}
