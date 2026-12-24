import type { Page } from "@playwright/test";
import type { CaasConfig } from "./types";

export class CaasPage {
  constructor(private readonly page: Page) {}

  async fill(config: CaasConfig) {
    await this.page
      .locator("#osac-dns-class")
      .selectOption(config.dnsClass ?? "dns.route53.dns");
    await this.page.fill("#osac-dns-zone", config.dnsZone);
  }
}
