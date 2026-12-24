import type { Page } from "@playwright/test";

export class ProvisionPage {
  constructor(private readonly page: Page) {}

  async clickProvision() {
    await this.page.getByRole("button", { name: "Provision" }).click();
  }

  async getStatus(): Promise<string> {
    const status = this.page.locator("[data-testid='provision-status']");
    if (await status.isVisible({ timeout: 2_000 }).catch(() => false)) {
      return (await status.textContent()) ?? "";
    }
    return "";
  }
}
