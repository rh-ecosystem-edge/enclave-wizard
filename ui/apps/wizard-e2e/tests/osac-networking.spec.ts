import { expect, test } from "@playwright/test";
import { WizardPage } from "../helpers/wizard-page";

const hub = {
  baseDomain: "osac-net.lab.local",
  clusterName: "edge-net",
  machineNetwork: "10.10.50.0/24",
  apiVIP: "10.10.50.200",
  ingressVIP: "10.10.50.201",
  rendezvousIP: "10.10.50.10",
  defaultDNS: "10.10.50.1",
  defaultGateway: "10.10.50.1",
  defaultPrefix: 24,
  pullSecret: '{"auths":{}}',
  sshPubKey: "ssh-rsa AAAA-test-key",
  hosts: [
    {
      name: "ctrl-01",
      macAddress: "00:00:00:00:01:01",
      ipAddress: "10.10.50.11",
      redfish: "10.10.50.1",
      redfishUser: "admin",
      redfishPassword: "password",
      rootDisk: "/dev/sda",
    },
    {
      name: "ctrl-02",
      macAddress: "00:00:00:00:01:02",
      ipAddress: "10.10.50.12",
      redfish: "10.10.50.1",
      redfishUser: "admin",
      redfishPassword: "password",
      rootDisk: "/dev/sda",
    },
    {
      name: "ctrl-03",
      macAddress: "00:00:00:00:01:03",
      ipAddress: "10.10.50.13",
      redfish: "10.10.50.1",
      redfishUser: "admin",
      redfishPassword: "password",
      rootDisk: "/dev/sda",
    },
  ],
};

test.describe("OSAC networking default seed", () => {
  test("writes empty k8sManager osacNetworking without changing the fabric manager", async ({
    page,
  }) => {
    const wizard = new WizardPage(page);
    await wizard.goto();
    await wizard.clickGetStarted();
    // OSAC-5255: CaaS requires VMaaS or BMaaS companion
    await wizard.selectFlavor("CaaS");
    await wizard.selectFlavor("VMaaS");
    await wizard.clickNext();

    await wizard.fillLandingZone({
      disconnected: false,
      lzBmcIP: "10.10.50.1",
    });
    await wizard.clickNext();

    await wizard.fillStorage({
      quayUser: "admin",
      quayPassword: "quaypass",
    });
    await wizard.clickNext();

    await wizard.fillHubCluster(hub);
    await wizard.clickNext();

    await expect(page.locator("#osac-fabric-manager")).toHaveText("None");

    await wizard.fillOsac({});
    await wizard.clickNext();

    // VMaaS sub-step (present because companion flavor is selected)
    await wizard.clickNext();

    await wizard.fillCaas({ dnsZone: "osac-net.lab.local" });
    await wizard.clickNext();

    const osacYaml = await wizard.getYamlContent("plugins/osac.yaml");
    expect(osacYaml).not.toContain("k8s_only");
    expect(osacYaml).toMatch(/k8sManager:\s*[""]{2}|k8sManager:\s*''/);
    expect(osacYaml).toMatch(/fabricManager:\s*[""]{2}|fabricManager:\s*''/);
    expect(osacYaml).toMatch(
      /osacProfilesList:[\s\S]*caas[\s\S]*vmaas|osacProfilesList:[\s\S]*vmaas[\s\S]*caas/,
    );
    expect(osacYaml).not.toContain("osacProfile:");

    // Path B: CaaS+VMaaS enables the OSAC stack plus cnv; no authorino
    const globalYaml = await wizard.getYamlContent("global.yaml");
    for (const plugin of [
      "trust-manager",
      "rhbk",
      "aap",
      "cnv",
      "amq-streams",
      "osac",
    ]) {
      expect(globalYaml).toContain(plugin);
    }
    expect(globalYaml).not.toContain("authorino");
    expect(globalYaml).not.toContain("gpu-passthrough");
  });
});

test.describe("OSAC-7715 Path C — BMaaS only", () => {
  test("writes osacProfilesList with bmaas only", async ({ page }) => {
    const wizard = new WizardPage(page);
    await wizard.goto();
    await wizard.clickGetStarted();
    await wizard.selectFlavor("BMaaS");
    await wizard.clickNext();

    await wizard.fillLandingZone({
      disconnected: false,
      lzBmcIP: "10.10.50.1",
    });
    await wizard.clickNext();

    await wizard.fillStorage({
      quayUser: "admin",
      quayPassword: "quaypass",
    });
    await wizard.clickNext();

    await wizard.fillHubCluster(hub);
    await wizard.clickNext();

    await expect(page.locator("#osac-fabric-manager")).toHaveText("None");
    await wizard.fillOsac({});
    await wizard.clickNext();

    // BMaaS-only: no VMaaS/CaaS sub-steps — Review next
    const osacYaml = await wizard.getYamlContent("plugins/osac.yaml");
    expect(osacYaml).toMatch(/osacProfilesList:[\s\S]*- bmaas/);
    expect(osacYaml).not.toContain("caas");
    expect(osacYaml).not.toContain("vmaas");
    expect(osacYaml).not.toContain("osacProfile:");
    expect(osacYaml).not.toContain("k8s_only");

    const globalYaml = await wizard.getYamlContent("global.yaml");
    for (const plugin of [
      "trust-manager",
      "rhbk",
      "aap",
      "amq-streams",
      "osac",
    ]) {
      expect(globalYaml).toContain(plugin);
    }
    expect(globalYaml).not.toContain("authorino");
  });
});
