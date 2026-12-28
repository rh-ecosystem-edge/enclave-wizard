import type { Locator, Page } from "@playwright/test";
import type {
  BareMetalProvisioningProvider,
  OsacConfig,
  OsacNetboxConfig,
  OsacNicoConfig,
} from "./types";

export class OsacPlatformPage {
  constructor(private readonly page: Page) {}

  async fill(config: OsacConfig) {
    const fileInput = this.page.locator("input[type='file']").first();
    if (config.aapLicenseFilePath) {
      await fileInput.setInputFiles(config.aapLicenseFilePath);
    } else {
      await fileInput.setInputFiles({
        name: config.aapLicenseFilename ?? "manifest.zip",
        mimeType: "application/zip",
        buffer: Buffer.from("PK\x03\x04fake-manifest-zip-content"),
      });
    }
    await this.page.getByText("Saved to:").waitFor({ timeout: 10_000 });

    if (config.byoDatabase) {
      await this.page.locator("#db-external").click();
      if (config.databaseUrl) {
        await this.page.fill("#database-url", config.databaseUrl);
      }
    }
    if (config.rhbkInstances != null) {
      await this.page
        .locator("#rhbk-instances input[type='number']")
        .fill(String(config.rhbkInstances));
    }
    if (config.rhbkDeployDatabase === false) {
      const toggle = this.page.locator("#rhbk-deploy-database");
      if (await toggle.isChecked()) await toggle.click();
    }
    if (config.rhbkDbSize)
      await this.page.fill("#rhbk-db-size", config.rhbkDbSize);

    if (config.netris) {
      await this.selectFabricManager("netris");
      await this.page.fill(
        "#osac-netris-controller-url",
        config.netris.controllerUrl,
      );
      await this.page.fill("#osac-netris-username", config.netris.username);
      await this.page.fill("#osac-netris-password", config.netris.password);
      await this.page.fill("#osac-netris-site-id", config.netris.siteId);
      await this.page.fill("#osac-netris-tenant-id", config.netris.tenantId);
      await this.page.fill(
        "#osac-netris-tenant-name",
        config.netris.tenantName,
      );
    }
    if (config.inventoryBackend) {
      await this.selectInventoryBackend(config.inventoryBackend);
    }
    if (config.nico) await this.fillNico(config.nico);
    if (config.netbox) await this.fillNetbox(config.netbox);
  }

  fabricManager(): Locator {
    return this.page.locator("#osac-fabric-manager");
  }

  netboxUrl(): Locator {
    return this.page.locator("#osac-netbox-url");
  }

  async fillMetal3Namespace(namespace: string) {
    await this.page.fill("#osac-metal3-namespace", namespace);
  }

  async selectFabricManager(manager: "none" | "netris") {
    const label = manager === "netris" ? /Netris/i : /^None\b/i;
    await this.fabricManager().click();
    await this.page.getByRole("option", { name: label }).click();
  }

  async selectInventoryBackend(backend: BareMetalProvisioningProvider) {
    const labelByBackend: Record<BareMetalProvisioningProvider, RegExp> = {
      metal3: /Metal3 \(BareMetalHost\)/i,
      bcm: /NVIDIA Base Command Manager \(BCM\)/i,
      netbox: /^NetBox/i,
      nico: /NVIDIA NICo/i,
      none: /^None\b/i,
    };
    await this.page.locator("#osac-bare-metal-provider").click();
    await this.page
      .getByRole("option", { name: labelByBackend[backend] })
      .click();
  }

  async fillNico(config: OsacNicoConfig) {
    await this.page.fill("#osacNicoUrl", config.url);
    await this.page.fill("#osacNicoOrg", config.org);
    if (config.siteId) await this.page.fill("#osacNicoSiteId", config.siteId);
    await this.page.fill("#osacNicoTokenUrl", config.tokenUrl);
    await this.page.fill("#osacNicoClientId", config.clientId);
    await this.page.fill("#osacNicoClientSecret", config.clientSecret);
    await this.page.fill(
      "#osacNicoMachinePoolSelector",
      JSON.stringify(config.machinePoolSelector),
    );
  }

  async fillNetbox(config: OsacNetboxConfig) {
    await this.page.fill("#osac-netbox-url", config.url);
    await this.page.fill("#osac-netbox-bmh-namespace", config.bmhNamespace);

    const tokenSourceToggle = this.page.locator("#osac-netbox-token-source");
    if (config.tokenValue != null) {
      await tokenSourceToggle.click();
      await this.page.getByRole("option", { name: /Plaintext token/i }).click();
      await this.page.fill("#osac-netbox-token-value", config.tokenValue);
    } else {
      await tokenSourceToggle.click();
      await this.page.getByRole("option", { name: /Existing Secret/i }).click();
      if (config.tokenSecret != null) {
        await this.page.fill("#osac-netbox-token-secret", config.tokenSecret);
      }
      if (config.tokenSecretKey != null) {
        await this.page.fill(
          "#osac-netbox-token-secret-key",
          config.tokenSecretKey,
        );
      }
    }

    const needsAdvanced =
      config.caCert != null ||
      config.caSecret != null ||
      config.allowInsecureHTTP === true;
    if (!needsAdvanced) return;

    const advancedToggle = this.page.getByText("NetBox advanced options", {
      exact: true,
    });
    if (await advancedToggle.isVisible().catch(() => false)) {
      await advancedToggle.click();
    }
    if (config.caCert != null) {
      const ca = this.page.getByLabel(/NetBox CA certificate/i);
      if (await ca.isVisible().catch(() => false)) {
        await ca.fill(config.caCert);
      } else {
        await this.page.locator("textarea").last().fill(config.caCert);
      }
    }
    if (config.caSecret != null) {
      await this.page.fill("#osac-netbox-ca-secret", config.caSecret);
    }
    if (config.allowInsecureHTTP === true) {
      const allow = this.page.locator("#osac-netbox-allow-http");
      if (!(await allow.isChecked())) {
        await this.page.locator('label[for="osac-netbox-allow-http"]').click();
      }
    }
  }
}
