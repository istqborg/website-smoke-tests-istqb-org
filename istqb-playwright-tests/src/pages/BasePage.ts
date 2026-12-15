import type { Page } from '@playwright/test';

export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  protected async goto(path: string): Promise<void> {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  async dismissConsentIfPresent(): Promise<void> {
    const candidates = [
      '#cookie_action_close_header',
      'button:has-text("Decline")',
      'button:has-text("Reject")',
      'button:has-text("Accept")',
    ];
    for (const selector of candidates) {
      const button = this.page.locator(selector).first();
      if (await button.isVisible().catch(() => false)) {
        await button.click().catch(() => {});
        await button.waitFor({ state: 'hidden', timeout: 3_000 }).catch(() => {});
        return;
      }
    }
  }
}
