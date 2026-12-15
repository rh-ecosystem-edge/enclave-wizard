import { expect, test } from "@playwright/test";
import { WizardPage } from "../helpers/wizard-page";

const hub = {
  baseDomain: "osac-netbox.lab.local",
  clusterName: "edge-netbox",
  machineNetwork: "10.10.60.0/24",
  apiVIP: "10.10.60.200",
  ingressVIP: "10.10.60.201",
  rendezvousIP: "10.10.60.10",
  defaultDNS: "10.10.60.1",
  defaultGateway: "10.10.60.1",
  defaultPrefix: 24,
  pullSecret: '{"auths":{}}',
  sshPubKey: "ssh-rsa AAAA-test-key",
  hosts: [
    {
      name: "ctrl-01",
      macAddress: "00:00:00:00:02:01",
      ipAddress: "10.10.60.11",
      redfish: "10.10.60.1",
      redfishUser: "admin",
      redfishPassword: "password",
      rootDisk: "/dev/sda",
    },
    {
      name: "ctrl-02",
      macAddress: "00:00:00:00:02:02",
      ipAddress: "10.10.60.12",
      redfish: "10.10.60.1",
      redfishUser: "admin",
      redfishPassword: "password",
      rootDisk: "/dev/sda",
    },
    {
      name: "ctrl-03",
      macAddress: "00:00:00:00:02:03",
      ipAddress: "10.10.60.13",
      redfish: "10.10.60.1",
      redfishUser: "admin",
      redfishPassword: "password",
      rootDisk: "/dev/sda",
    },
  ],
};

const NETBOX_TOKEN = "e2e-netbox-plaintext-token";

async function reachOsacStep(
  wizard: WizardPage,
  page: import("@playwright/test").Page,
) {
  await wizard.goto();
  await wizard.clickGetStarted();
  // Wait for experiences/schema before selecting flavors (same as other e2e).
  await page.waitForLoadState("networkidle");
  const bmaas = page.getByRole("button", {
    name: /(Selected|Click to select)\s+BMaaS\b/,
  });
  await expect(bmaas).toBeVisible();
  await bmaas.click();
  // Retry once if the first click did not toggle selection.
  if (
    !(await page
      .getByRole("button", { name: /Selected\s+BMaaS\b/ })
      .isVisible()
      .catch(() => false))
  ) {
    await bmaas.click();
  }
  await expect(
    page.getByRole("button", { name: /Selected\s+BMaaS\b/ }),
  ).toBeVisible({ timeout: 10_000 });
  await wizard.clickNext();

  await wizard.fillLandingZone({
    disconnected: false,
    lzBmcIP: "10.10.60.1",
  });
  await wizard.clickNext();

  await wizard.fillStorage({
    quayUser: "admin",
    quayPassword: "quaypass",
  });
  await wizard.clickNext();

  await wizard.fillHubCluster(hub);
  await wizard.clickNext();
}

test.describe("OSAC-7716 NetBox inventory", () => {
  test("happy path writes NetBox keys and never hostClass", async ({
    page,
  }) => {
    const wizard = new WizardPage(page);
    await reachOsacStep(wizard, page);

    await wizard.fillOsac({
      inventoryBackend: "netbox",
      netbox: {
        url: "https://netbox.example.com",
        bmhNamespace: "openshift-machine-api",
        tokenValue: NETBOX_TOKEN,
      },
    });
    await wizard.clickNext();

    const osacYaml = await wizard.getYamlContent("plugins/osac.yaml");
    expect(osacYaml).toContain("osacNetboxEnabled: true");
    expect(osacYaml).toContain("osacNetboxUrl: https://netbox.example.com");
    expect(osacYaml).toContain("osacNetboxBmhNamespace: openshift-machine-api");
    expect(osacYaml).toMatch(/osacProfilesList:[\s\S]*- bmaas/);
    // Plaintext source sets tokenValue; Secret keys omitted when cleared by XOR
    expect(osacYaml).toMatch(/osacNetboxTokenValue:\s*['"]?\*\*\*['"]?/);
    expect(osacYaml).not.toContain("osacNetboxTokenSecret");
    expect(osacYaml).not.toContain(NETBOX_TOKEN);
    expect(osacYaml).not.toContain("osacNetboxHostClass");
  });

  test("Secret path writes name/key and omits tokenValue", async ({ page }) => {
    const wizard = new WizardPage(page);
    await reachOsacStep(wizard, page);

    await wizard.fillOsac({
      inventoryBackend: "netbox",
      netbox: {
        url: "https://netbox.example.com",
        bmhNamespace: "openshift-machine-api",
        tokenSecret: "my-netbox-token",
        tokenSecretKey: "api-token",
      },
    });
    await wizard.clickNext();

    const osacYaml = await wizard.getYamlContent("plugins/osac.yaml");
    expect(osacYaml).toContain("osacNetboxEnabled: true");
    expect(osacYaml).toContain("osacNetboxTokenSecret: my-netbox-token");
    expect(osacYaml).toContain("osacNetboxTokenSecretKey: api-token");
    expect(osacYaml).not.toContain("osacNetboxTokenValue");
  });

  test("switching away from NetBox clears NetBox payload keys", async ({
    page,
  }) => {
    const wizard = new WizardPage(page);
    await reachOsacStep(wizard, page);

    await wizard.fillOsac({
      inventoryBackend: "netbox",
      netbox: {
        url: "https://netbox.example.com",
        bmhNamespace: "openshift-machine-api",
        tokenValue: NETBOX_TOKEN,
      },
    });
    await wizard.selectInventoryBackend("metal3");
    await page.fill("#osac-metal3-namespace", "openshift-machine-api");
    await wizard.clickNext();

    const osacYaml = await wizard.getYamlContent("plugins/osac.yaml");
    for (const key of [
      "osacNetboxEnabled",
      "osacNetboxUrl",
      "osacNetboxBmhNamespace",
      "osacNetboxTokenValue",
      "osacNetboxTokenSecret",
      "osacNetboxTokenSecretKey",
      "osacNetboxCaCert",
      "osacNetboxCaSecret",
      "osacNetboxAllowInsecureHTTP",
    ]) {
      expect(osacYaml).not.toContain(key);
    }
    expect(osacYaml).not.toContain("osacNetboxHostClass");
    expect(osacYaml).toContain("osacMetal3Enabled: true");
  });

  test("HTTP:// URL is blocked without allowInsecureHTTP", async ({ page }) => {
    const wizard = new WizardPage(page);
    await reachOsacStep(wizard, page);

    await wizard.fillOsac({
      inventoryBackend: "netbox",
      netbox: {
        url: "HTTP://netbox.example.com",
        bmhNamespace: "openshift-machine-api",
      },
    });
    await wizard.clickNext();

    // Still on OSAC / Configure — URL field shows error; Review tab absent
    await expect(page.locator("#osac-netbox-url")).toBeVisible();
    await expect(
      page.getByRole("tab", { name: "plugins/osac.yaml" }),
    ).toHaveCount(0);
  });

  test("http:// URL passes when allowInsecureHTTP is enabled", async ({
    page,
  }) => {
    const wizard = new WizardPage(page);
    await reachOsacStep(wizard, page);

    await wizard.fillOsac({
      inventoryBackend: "netbox",
      netbox: {
        url: "http://netbox.example.com",
        bmhNamespace: "openshift-machine-api",
        allowInsecureHTTP: true,
      },
    });
    await wizard.clickNext();

    const osacYaml = await wizard.getYamlContent("plugins/osac.yaml");
    expect(osacYaml).toContain("osacNetboxUrl: http://netbox.example.com");
    expect(osacYaml).toContain("osacNetboxAllowInsecureHTTP: true");
  });

  test("Plaintext source: Review shows *** while Write persists raw token", async ({
    page,
    request,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const wizard = new WizardPage(page);
    await reachOsacStep(wizard, page);

    await wizard.fillOsac({
      inventoryBackend: "netbox",
      netbox: {
        url: "https://netbox.example.com",
        bmhNamespace: "openshift-machine-api",
        tokenValue: NETBOX_TOKEN,
      },
    });
    await wizard.clickNext();

    const reviewYaml = await wizard.getYamlContent("plugins/osac.yaml");
    expect(reviewYaml).toMatch(/osacNetboxTokenValue:\s*['"]?\*\*\*['"]?/);
    expect(reviewYaml).not.toContain(NETBOX_TOKEN);

    await wizard.clickCopyAll();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toMatch(/osacNetboxTokenValue:\s*['"]?\*\*\*['"]?/);
    expect(clipboard).not.toContain(NETBOX_TOKEN);

    await wizard.clickNext(); // Generate
    await wizard.clickWriteConfiguration();
    await wizard.waitForWriteSuccess();

    const baseURL = process.env.WIZARD_URL || "https://localhost:3443";
    const res = await request.get(`${baseURL}/api/v1/config`, {
      ignoreHTTPSErrors: true,
    });
    if (res.ok()) {
      const body = await res.json();
      const plugins = body.plugins as Record<string, unknown> | undefined;
      const osac = (plugins?.osac ?? body.osac) as
        | Record<string, unknown>
        | undefined;
      const global = body.global as Record<string, unknown> | undefined;
      const token = osac?.osacNetboxTokenValue ?? global?.osacNetboxTokenValue;
      expect(token).toBe(NETBOX_TOKEN);
    } else {
      // Auth-gated environments: Review redaction already asserted; skip disk read.
      test.info().annotations.push({
        type: "note",
        description: `GET /api/v1/config returned ${res.status()}; persist checked via Review isolation only`,
      });
    }
  });
});
