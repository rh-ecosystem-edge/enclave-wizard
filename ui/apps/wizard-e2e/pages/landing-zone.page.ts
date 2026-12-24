import { expect, type Page } from "@playwright/test";
import type { LandingZoneConfig } from "./types";

export class LandingZonePage {
  constructor(private readonly page: Page) {}

  async fill(config: LandingZoneConfig) {
    await this.fillSchemaField("global.lzBmcIP", config.lzBmcIP);
    if (config.lzBmcHostname) {
      await this.fillSchemaField("global.lzBmcHostname", config.lzBmcHostname);
    }

    const checkbox = this.page.locator("#disconnected-toggle");
    if (config.disconnected !== (await checkbox.isChecked())) {
      await expect(checkbox).toBeEnabled();
      await checkbox.click();
    }
  }

  private async fillSchemaField(path: string, value: string) {
    await this.page.fill(`#field-${path.replace(/\./g, "\\.")}`, value);
  }
}
