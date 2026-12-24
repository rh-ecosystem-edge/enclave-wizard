import type { Page } from "@playwright/test";
import type { HubClusterConfig } from "./types";

export class HubClusterPage {
  constructor(private readonly page: Page) {}

  async fill(config: HubClusterConfig) {
    await this.fillSchemaField("global.baseDomain", config.baseDomain);
    await this.fillSchemaField("global.clusterName", config.clusterName);
    await this.fillSchemaField("global.machineNetwork", config.machineNetwork);
    await this.fillSchemaField("global.apiVIP", config.apiVIP);
    await this.fillSchemaField("global.ingressVIP", config.ingressVIP);
    await this.fillSchemaField("global.rendezvousIP", config.rendezvousIP);
    await this.fillSchemaField("global.defaultDNS", config.defaultDNS);
    await this.fillSchemaField("global.defaultGateway", config.defaultGateway);
    await this.page.fill(
      "#field-global\\.defaultPrefix",
      String(config.defaultPrefix),
    );
    await this.page.fill("#pull-secret", config.pullSecret);
    await this.page.fill("#ssh-pub-key", config.sshPubKey);

    while (
      await this.page
        .locator('button[aria-label^="Remove node"]')
        .first()
        .isVisible({ timeout: 500 })
        .catch(() => false)
    ) {
      await this.page
        .locator('button[aria-label^="Remove node"]')
        .first()
        .click();
      await this.page.waitForTimeout(200); // Wait for the repeated form row to unmount.
    }

    for (const [index, host] of config.hosts.entries()) {
      const addButton = this.page.getByRole("button", { name: "Add node" });
      await addButton.scrollIntoViewIfNeeded();
      await addButton.click();
      await this.page.locator(`#node-${index}-name`).waitFor();
      await this.page.fill(`#node-${index}-name`, host.name);
      await this.page.fill(`#node-${index}-mac`, host.macAddress);
      await this.page.fill(`#node-${index}-ip`, host.ipAddress);
      await this.page.fill(`#node-${index}-redfish`, host.redfish);
      await this.page.fill(`#node-${index}-rfuser`, host.redfishUser);
      await this.page.fill(`#node-${index}-rfpass`, host.redfishPassword);
      await this.page.fill(`#node-${index}-rootdisk`, host.rootDisk);
      if (host.bmcSystemId) {
        await this.page.fill(`#node-${index}-bmcsystemid`, host.bmcSystemId);
      }
    }
  }

  private async fillSchemaField(path: string, value: string) {
    await this.page.fill(`#field-${path.replace(/\./g, "\\.")}`, value);
  }
}
