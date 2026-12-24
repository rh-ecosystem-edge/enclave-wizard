import { expect, test } from "@playwright/test";
import yaml from "js-yaml";
import { WizardPage } from "../helpers/wizard-page";

test.describe("Disconnected + ODF + GPU scenario", () => {
  let wizard: WizardPage;

  test.beforeEach(async ({ page }) => {
    wizard = new WizardPage(page);
  });

  test("completes full wizard flow with disconnected, ODF, and GPU enabled", async ({
    page,
  }) => {
    await wizard.goto();
    await wizard.clickGetStarted();

    // Select VMaaS flavor (includes GPU passthrough option)
    await wizard.selectFlavor("VMaaS");
    await wizard.clickNext();

    // Landing Zone: disconnected mode is gated behind FEATURES.disconnected.
    // Exercise disconnected: true once enabled; otherwise verify it stays disabled
    // while continuing to test the ODF + VMaaS + GPU flow.
    const disconnectedToggle = page.locator("#disconnected-toggle");
    const disconnectedEnabled = await disconnectedToggle.isEnabled();
    if (!disconnectedEnabled) {
      await expect(disconnectedToggle).toBeDisabled();
    }
    await wizard.fillLandingZone({
      disconnected: disconnectedEnabled,
      lzBmcIP: "172.20.0.1",
    });
    await wizard.clickNext();

    // Storage: ODF + quay credentials
    await wizard.fillStorage({
      storagePlugin: "odf",
      odfExternalConfig: '{"clusterID":"e2e-ceph"}',
      quayUser: "registry-admin",
      quayPassword: "odf-gpu-secret",
      quayBackend: "LocalStorage",
    });
    await wizard.clickNext();

    // Hub Cluster
    await wizard.fillHubCluster({
      baseDomain: "odf-gpu.enclave.io",
      clusterName: "gpu-mgmt",
      machineNetwork: "172.20.0.0/24",
      apiVIP: "172.20.0.200",
      ingressVIP: "172.20.0.201",
      rendezvousIP: "172.20.0.10",
      defaultDNS: "172.20.0.1",
      defaultGateway: "172.20.0.1",
      defaultPrefix: 24,
      pullSecret: '{"auths":{}}',
      sshPubKey: "ssh-rsa AAAA-gpu-test",
      hosts: [
        {
          name: "gpu-node-01",
          macAddress: "AA:BB:CC:DD:01:01",
          ipAddress: "172.20.0.11",
          redfish: "172.20.0.100",
          redfishUser: "admin",
          redfishPassword: "redfish01",
          rootDisk: "/dev/sda",
        },
        {
          name: "gpu-node-02",
          macAddress: "AA:BB:CC:DD:01:02",
          ipAddress: "172.20.0.12",
          redfish: "172.20.0.101",
          redfishUser: "admin",
          redfishPassword: "redfish02",
          rootDisk: "/dev/sda",
        },
        {
          name: "gpu-node-03",
          macAddress: "AA:BB:CC:DD:01:03",
          ipAddress: "172.20.0.13",
          redfish: "172.20.0.102",
          redfishUser: "admin",
          redfishPassword: "redfish03",
          rootDisk: "/dev/sda",
        },
      ],
    });
    await wizard.clickNext();

    // OSAC Platform step: upload AAP license
    await wizard.fillOsac({});
    await wizard.clickNext();

    // VMaaS step — wait for plugin schema loading to settle, then handle either
    // the fallback GPU checkbox or the schema-driven GPU field explicitly.
    const schemaSpinner = page.locator(
      '[aria-label="Loading plugin configuration"]',
    );
    await expect(schemaSpinner).toBeHidden({ timeout: 10_000 });

    const fallbackGpuCheckbox = page.locator("#enable-gpu");
    const schemaGpuCheckbox = page.locator("#field-global\\.gpuPassthrough");
    let gpuFormMode: "fallback" | "schema" | null = null;
    if (await fallbackGpuCheckbox.isVisible().catch(() => false)) {
      await wizard.enableGpuPassthrough();
      await expect(fallbackGpuCheckbox).toBeChecked();
      gpuFormMode = "fallback";
    } else if (await schemaGpuCheckbox.isVisible().catch(() => false)) {
      if (!(await schemaGpuCheckbox.isChecked())) {
        await schemaGpuCheckbox.click();
      }
      await expect(schemaGpuCheckbox).toBeChecked();
      gpuFormMode = "schema";
    }
    expect(
      gpuFormMode,
      "Expected GPU fallback (#enable-gpu) or schema (#field-global.gpuPassthrough) control on VMaaS step",
    ).not.toBeNull();

    // Review
    await wizard.clickNext();
    const globalYaml = await wizard.getYamlContent("global.yaml");
    const parsedGlobal = yaml.load(globalYaml) as {
      baseDomain?: string;
      storage_plugin?: string;
      enabled_plugins?: string[];
      gpuPassthrough?: boolean;
    };
    expect(parsedGlobal.baseDomain).toBe("odf-gpu.enclave.io");
    expect(parsedGlobal.storage_plugin).toBe("odf");
    expect(parsedGlobal.enabled_plugins).toContain("odf");
    if (gpuFormMode === "fallback") {
      expect(parsedGlobal.enabled_plugins).toContain("nvidia-gpu");
    } else {
      expect(
        parsedGlobal.gpuPassthrough === true ||
          parsedGlobal.enabled_plugins?.includes("nvidia-gpu"),
      ).toBe(true);
    }

    await wizard.clickValidate();

    // Navigate to Deploy step
    await wizard.clickNext();
  });
});
