import type { Page } from "@playwright/test";
import type { StorageConfig } from "./types";

export class StoragePage {
  constructor(private readonly page: Page) {}

  async fill(config: StorageConfig) {
    if (config.storagePlugin === "odf") {
      await this.page.locator("#storage-odf").click();
      if (config.odfExternalConfig) {
        await this.page.fill("#odf-external-config", config.odfExternalConfig);
      }
    } else if (config.storagePlugin === "vast-csi") {
      await this.page.locator("#storage-vast").click();
    } else {
      await this.page.locator("#storage-lvms").click();
    }

    if (config.quayBackend === "RadosGWStorage") {
      await this.page.locator("#quay-rgw").click();
    } else {
      await this.page.locator("#quay-local").click();
    }

    if (config.rgw) {
      await this.page.fill("#rgw-access_key", config.rgw.access_key);
      await this.page.fill("#rgw-secret_key", config.rgw.secret_key);
      await this.page.fill("#rgw-bucket_name", config.rgw.bucket_name);
      await this.page.fill("#rgw-hostname", config.rgw.hostname);
    }
    if (config.quayUser) await this.page.fill("#quay-user", config.quayUser);
    if (config.quayPassword) {
      await this.page.fill("#quay-password", config.quayPassword);
    }
  }
}
