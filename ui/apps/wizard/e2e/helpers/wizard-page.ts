import { readFile } from "node:fs/promises";
import { type Download, expect, type Page } from "@playwright/test";

export interface LandingZoneConfig {
  disconnected: boolean;
  lzBmcIP: string;
  lzBmcHostname?: string;
}

export interface StorageConfig {
  storagePlugin?: string;
  quayUser?: string;
  quayPassword?: string;
  quayBackend?: string;
  rgw?: {
    access_key: string;
    secret_key: string;
    bucket_name: string;
    hostname: string;
  };
  enableOdf?: boolean;
  odfExternalConfig?: string;
}

export interface HostEntry {
  name: string;
  macAddress: string;
  ipAddress: string;
  redfish: string;
  redfishUser: string;
  redfishPassword: string;
  rootDisk: string;
  bmcSystemId?: string;
}

export interface HubClusterConfig {
  baseDomain: string;
  clusterName: string;
  machineNetwork: string;
  apiVIP: string;
  ingressVIP: string;
  rendezvousIP: string;
  defaultDNS: string;
  defaultGateway: string;
  defaultPrefix: number;
  pullSecret: string;
  sshPubKey: string;
  hosts: HostEntry[];
}

export interface OsacNetrisConfig {
  controllerUrl: string;
  username: string;
  password: string;
  siteId: string;
  tenantId: string;
  tenantName: string;
}

export type BareMetalProvisioningProvider =
  | "none"
  | "bcm"
  | "metal3"
  | "netbox";

export interface OsacNetboxConfig {
  url: string;
  bmhNamespace: string;
  tokenValue?: string;
  tokenSecret?: string;
  tokenSecretKey?: string;
  caCert?: string;
  caSecret?: string;
  allowInsecureHTTP?: boolean;
}

export interface OsacConfig {
  aapLicenseFilePath?: string;
  aapLicenseFilename?: string;
  byoDatabase?: boolean;
  databaseUrl?: string;
  rhbkInstances?: number;
  rhbkDeployDatabase?: boolean;
  rhbkDbSize?: string;
  /** When set, selects Netris fabric manager and fills connection fields. */
  netris?: OsacNetrisConfig;
  /** BMaaS bare-metal provisioning provider (visible when BMaaS flavor is selected). */
  inventoryBackend?: BareMetalProvisioningProvider;
  netbox?: OsacNetboxConfig;
}

export interface CaasConfig {
  dnsClass?: string;
  dnsZone: string;
}

export class WizardPage {
  private freshConfigRouteInstalled = false;

  constructor(private page: Page) {}

  async goto(options: { freshConfig?: boolean } = {}) {
    const { freshConfig = true } = options;
    if (freshConfig && !this.freshConfigRouteInstalled) {
      await this.page.route("**/api/v1/config", (route) => {
        if (route.request().method() === "GET") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              global: {},
              certificates: {},
              cloudInfra: {},
            }),
          });
        }
        return route.continue();
      });
      this.freshConfigRouteInstalled = true;
    } else if (!freshConfig && this.freshConfigRouteInstalled) {
      await this.page.unroute("**/api/v1/config");
      this.freshConfigRouteInstalled = false;
    }
    await this.page.goto("/wizard");
    await this.page.waitForLoadState("networkidle");
  }

  // --- Auth: Login & Change Password ---

  async login(password: string) {
    await this.page.fill("#login-password", password);
    await this.page.getByRole("button", { name: "Sign in" }).click();
  }

  async changePassword(newPassword: string) {
    await this.page.locator("#new-password").click();
    await this.page.locator("#new-password").pressSequentially(newPassword);
    await this.page.locator("#confirm-password").click();
    await this.page.locator("#confirm-password").pressSequentially(newPassword);
    await this.page.waitForTimeout(300);
    await this.page.getByRole("button", { name: "Change password" }).click();
  }

  // --- Step: Welcome ---

  async clickGetStarted() {
    await this.page.getByRole("button", { name: "Get started" }).click();
  }

  // --- Step: Select Flavor ---

  async selectFlavor(title: string) {
    // Prefer the flavor card control — getByText(title) also matches constraint
    // alerts like "CaaS requires VMaaS or BMaaS."
    const selected = this.page.getByRole("button", {
      name: new RegExp(`^Selected\\s+${title}\\b`),
    });
    if (await selected.isVisible().catch(() => false)) {
      return;
    }
    await this.page
      .getByRole("button", {
        name: new RegExp(`^Click to select\\s+${title}\\b`),
      })
      .click();
    await expect(selected).toBeVisible();
  }

  async clickNext() {
    const next = this.page.getByRole("button", { name: "Next" });
    const cont = this.page.getByRole("button", { name: "Continue" });
    if (await cont.isVisible({ timeout: 1000 }).catch(() => false)) {
      await cont.click();
    } else {
      await next.click();
    }
    await this.page.waitForTimeout(500);
  }

  async navigateToSubStep(label: string) {
    await this.page.getByText(label, { exact: true }).click();
    await this.page.waitForTimeout(500);
  }

  async clickBack() {
    await this.page.getByRole("button", { name: "Back" }).click();
  }

  // --- Step: Landing Zone ---

  async fillLandingZone(config: LandingZoneConfig) {
    await this.fillSchemaField("global.lzBmcIP", config.lzBmcIP);
    if (config.lzBmcHostname) {
      await this.fillSchemaField("global.lzBmcHostname", config.lzBmcHostname);
    }

    const checkbox = this.page.locator("#disconnected-toggle");
    const isChecked = await checkbox.isChecked();
    if (config.disconnected !== isChecked) {
      await expect(checkbox).toBeEnabled();
      await checkbox.click();
    }
  }

  // --- Step: Storage ---

  async fillStorage(config: StorageConfig) {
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

    if (config.quayUser) {
      await this.page.fill("#quay-user", config.quayUser);
    }
    if (config.quayPassword) {
      await this.page.fill("#quay-password", config.quayPassword);
    }
  }

  // --- Step: Hub Cluster ---

  async fillHubCluster(config: HubClusterConfig) {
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

    // Remove any existing hosts first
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
      await this.page.waitForTimeout(200);
    }

    for (let i = 0; i < config.hosts.length; i++) {
      const host = config.hosts[i];
      const addBtn = this.page.getByRole("button", { name: "Add node" });
      await addBtn.scrollIntoViewIfNeeded();
      await addBtn.click();
      await this.page.locator(`#node-${i}-name`).waitFor();
      await this.page.fill(`#node-${i}-name`, host.name);
      await this.page.fill(`#node-${i}-mac`, host.macAddress);
      await this.page.fill(`#node-${i}-ip`, host.ipAddress);
      await this.page.fill(`#node-${i}-redfish`, host.redfish);
      await this.page.fill(`#node-${i}-rfuser`, host.redfishUser);
      await this.page.fill(`#node-${i}-rfpass`, host.redfishPassword);
      await this.page.fill(`#node-${i}-rootdisk`, host.rootDisk);
      if (host.bmcSystemId) {
        await this.page.fill(`#node-${i}-bmcsystemid`, host.bmcSystemId);
      }
    }
  }

  // --- Step: GPU / VMaaS ---

  async enableGpuPassthrough() {
    const checkbox = this.page.locator("#enable-gpu");
    if (!(await checkbox.isChecked())) {
      await checkbox.click();
    }
  }

  // --- Step: CaaS ---

  async fillCaas(config: CaasConfig) {
    await this.page
      .locator("#osac-dns-class")
      .selectOption(config.dnsClass ?? "dns.route53.dns");
    await this.page.fill("#osac-dns-zone", config.dnsZone);
  }

  // --- Step: OSAC Platform ---

  async fillOsac(config: OsacConfig) {
    const fileInput = this.page.locator("input[type='file']").first();
    if (config.aapLicenseFilePath) {
      await fileInput.setInputFiles(config.aapLicenseFilePath);
    } else {
      const filename = config.aapLicenseFilename ?? "manifest.zip";
      await fileInput.setInputFiles({
        name: filename,
        mimeType: "application/zip",
        buffer: Buffer.from("PK\x03\x04fake-manifest-zip-content"),
      });
    }
    await this.page.getByText("Saved to:").waitFor({ timeout: 10_000 });

    // Database backend
    if (config.byoDatabase) {
      await this.page.locator("#db-external").click();
      if (config.databaseUrl) {
        await this.page.fill("#database-url", config.databaseUrl);
      }
    }

    // RHBK instances (NumberInput — target the inner input element)
    if (config.rhbkInstances != null) {
      const input = this.page.locator("#rhbk-instances input[type='number']");
      await input.fill(String(config.rhbkInstances));
    }

    // RHBK deploy database toggle
    if (config.rhbkDeployDatabase === false) {
      const toggle = this.page.locator("#rhbk-deploy-database");
      if (await toggle.isChecked()) {
        await toggle.click();
      }
    }

    // RHBK database size
    if (config.rhbkDbSize) {
      await this.page.fill("#rhbk-db-size", config.rhbkDbSize);
    }

    // Fabric manager (Netris) — always visible on OSAC step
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
    if (config.netbox) {
      await this.fillNetbox(config.netbox);
    }
  }

  /** Select OSAC fabric manager (Netris | None). */
  async selectFabricManager(manager: "none" | "netris") {
    const label = manager === "netris" ? /Netris/i : /^None\b/i;
    await this.page.locator("#osac-fabric-manager").click();
    await this.page.getByRole("option", { name: label }).click();
  }

  /** Select BMaaS bare-metal provisioning provider (BCM | Metal3 | NetBox | None). */
  async selectInventoryBackend(backend: BareMetalProvisioningProvider) {
    const labelByBackend: Record<BareMetalProvisioningProvider, RegExp> = {
      metal3: /Metal3 \(BareMetalHost\)/i,
      bcm: /NVIDIA Base Command Manager \(BCM\)/i,
      netbox: /^NetBox/i,
      none: /^None\b/i,
    };
    await this.page.locator("#osac-bare-metal-provider").click();
    await this.page
      .getByRole("option", { name: labelByBackend[backend] })
      .click();
  }

  async fillNetbox(config: OsacNetboxConfig) {
    await this.page.fill("#osac-netbox-url", config.url);
    await this.page.fill("#osac-netbox-bmh-namespace", config.bmhNamespace);

    // Plaintext XOR Secret: open the source select, pick an option, then fill fields.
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
    if (needsAdvanced) {
      const advancedToggle = this.page.getByText("NetBox advanced options", {
        exact: true,
      });
      if (await advancedToggle.isVisible().catch(() => false)) {
        await advancedToggle.click();
      }
      if (config.caCert != null) {
        // CertificateField uses a textarea; prefer role/label if id differs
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
          // PF Switch: the toggle span intercepts clicks on the input.
          await this.page
            .locator('label[for="osac-netbox-allow-http"]')
            .click();
        }
      }
    }
  }

  // --- Step: Review ---

  async getYamlContent(tab: string): Promise<string> {
    await this.page.getByRole("tab", { name: tab }).click();
    const editor = this.page.locator(".cm-content");
    await editor.waitFor();
    const fullDoc = await editor.evaluate((el) => {
      // Prefer YamlEditor's supported EditorView.findFromDOM / state.doc accessor.
      const container = el.closest(".cm-editor")?.parentElement as
        | (HTMLElement & { getYamlDocument?: () => string })
        | null;
      if (typeof container?.getYamlDocument === "function") {
        return container.getYamlDocument();
      }
      // Fallback for older deployed UI builds: @codemirror/view 6.43+ uses cmTile.root.view.
      const cmEl = el as unknown as {
        cmTile?: {
          root?: { view?: { state?: { doc?: { toString(): string } } } };
        };
        cmView?: { view?: { state?: { doc?: { toString(): string } } } };
      };
      const view = cmEl.cmTile?.root?.view ?? cmEl.cmView?.view;
      return view?.state?.doc?.toString() ?? null;
    });
    return fullDoc ?? (await editor.textContent()) ?? "";
  }

  async clickValidate() {
    await this.page.getByRole("button", { name: "Validate" }).click();
    await this.page.waitForSelector('[class*="alert"]', { timeout: 30_000 });
  }

  async clickCopyAll() {
    await this.page.getByRole("button", { name: "Copy all" }).click();
  }

  async clickDownloadFiles() {
    await this.page.getByRole("button", { name: "Download files" }).click();
  }

  async downloadConfigFiles(): Promise<
    Map<string, { download: Download; content: string }>
  > {
    const results = new Map<string, { download: Download; content: string }>();
    const downloads: Download[] = [];

    const collectDownloads = (d: Download) => downloads.push(d);
    this.page.on("download", collectDownloads);

    await this.page.getByRole("button", { name: "Download files" }).click();
    await this.page.waitForTimeout(1_000);

    this.page.removeListener("download", collectDownloads);

    for (const download of downloads) {
      const path = await download.path();
      if (path) {
        const content = await readFile(path, "utf-8");
        results.set(download.suggestedFilename(), { download, content });
      }
    }
    return results;
  }

  async isValidationSuccess(): Promise<boolean> {
    return this.page
      .getByText("Configuration is valid")
      .isVisible({ timeout: 5_000 });
  }

  // --- Step: Generate ---

  async clickWriteConfiguration() {
    // Legacy: tries "Write configuration" first, falls back to "Deploy"
    const writeBtn = this.page.getByRole("button", {
      name: "Write configuration",
    });
    const deployBtn = this.page.getByRole("button", { name: "Deploy" });
    if (await writeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await writeBtn.click();
    } else {
      await deployBtn.click();
    }
  }

  async waitForWriteSuccess() {
    // Wait for the success message, or continue after 5 seconds.
    const written = this.page.getByText("Configuration written successfully");
    await Promise.race([
      written.waitFor({ timeout: 30_000 }).catch(() => {}),
      this.page.waitForTimeout(5_000),
    ]);
  }

  // --- Step: Provision ---

  async clickProvision() {
    await this.page.getByRole("button", { name: "Provision" }).click();
  }

  async getProvisionStatusFromPage(): Promise<string> {
    const statusEl = this.page.locator("[data-testid='provision-status']");
    if (await statusEl.isVisible({ timeout: 2_000 }).catch(() => false)) {
      return (await statusEl.textContent()) ?? "";
    }
    return "";
  }

  // --- Helpers ---

  private async fillSchemaField(path: string, value: string) {
    const selector = `#field-${path.replace(/\./g, "\\.")}`;
    await this.page.fill(selector, value);
  }

  private async selectSchemaField(path: string, value: string) {
    const selector = `#field-${path.replace(/\./g, "\\.")}`;
    await this.page.selectOption(selector, value);
  }
}
