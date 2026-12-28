import { expect, test } from "../fixtures/wizard.fixture";
import { configureThroughHub } from "../flows/configure-through-hub.flow";

const hubCluster = {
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
  hosts: [1, 2, 3].map((node) => ({
    name: `ctrl-0${node}`,
    macAddress: `00:00:00:00:01:0${node}`,
    ipAddress: `10.10.50.1${node}`,
    redfish: "10.10.50.1",
    redfishUser: "admin",
    redfishPassword: "password",
    rootDisk: "/dev/sda",
  })),
};

test.describe("OSAC networking default seed", () => {
  test("writes empty k8sManager osacNetworking without changing the fabric manager", async ({
    wizard,
  }) => {
    await configureThroughHub(wizard, {
      flavors: ["CaaS", "VMaaS"],
      landingZone: { disconnected: false, lzBmcIP: "10.10.50.1" },
      storage: { quayUser: "admin", quayPassword: "quaypass" },
      hubCluster,
    });
    await expect(wizard.osac.fabricManager()).toHaveText("None");
    await wizard.osac.fill({});
    await wizard.shell.clickNext();
    await wizard.shell.clickNext();
    await wizard.caas.fill({ dnsZone: "osac-net.lab.local" });
    await wizard.shell.clickNext();

    const osacYaml = await wizard.review.getYamlContent("plugins/osac.yaml");
    expect(osacYaml).not.toContain("k8s_only");
    expect(osacYaml).toMatch(/k8sManager:\s*[""]{2}|k8sManager:\s*''/);
    expect(osacYaml).toMatch(/fabricManager:\s*[""]{2}|fabricManager:\s*''/);
    expect(osacYaml).toMatch(
      /osacProfilesList:[\s\S]*caas[\s\S]*vmaas|osacProfilesList:[\s\S]*vmaas[\s\S]*caas/,
    );
    expect(osacYaml).not.toContain("osacProfile:");
    const globalYaml = await wizard.review.getYamlContent("global.yaml");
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
  test("writes osacProfilesList with bmaas only", async ({ wizard }) => {
    await configureThroughHub(wizard, {
      flavors: ["BMaaS"],
      landingZone: { disconnected: false, lzBmcIP: "10.10.50.1" },
      storage: { quayUser: "admin", quayPassword: "quaypass" },
      hubCluster,
    });
    await expect(wizard.osac.fabricManager()).toHaveText("None");
    await wizard.osac.fill({});
    await wizard.shell.clickNext();
    const osacYaml = await wizard.review.getYamlContent("plugins/osac.yaml");
    expect(osacYaml).toMatch(/osacProfilesList:[\s\S]*- bmaas/);
    expect(osacYaml).not.toContain("caas");
    expect(osacYaml).not.toContain("vmaas");
    expect(osacYaml).not.toContain("osacProfile:");
    expect(osacYaml).not.toContain("k8s_only");
    const globalYaml = await wizard.review.getYamlContent("global.yaml");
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

test.describe("OSAC-9055 NICo inventory", () => {
  test.beforeEach(async ({ wizard }) => {
    await configureThroughHub(wizard, {
      flavors: ["BMaaS"],
      landingZone: { disconnected: false, lzBmcIP: "10.10.50.1" },
      storage: { quayUser: "admin", quayPassword: "quaypass" },
      hubCluster,
    });
    await wizard.osac.fill({
      inventoryBackend: "nico",
      nico: {
        url: "https://api.example.com",
        org: "demo",
        tokenUrl: "https://auth.example.com/token",
        clientId: "osac",
        clientSecret: "wizard-example",
        machinePoolSelector: { pool: "east" },
      },
    });
  });

  test("writes disabled provisioning and redacts the NICo secret", async ({
    wizard,
  }) => {
    await expect(wizard.osac.fabricManager()).toHaveText("None");
    await wizard.shell.clickNext();
    const yaml = await wizard.review.getYamlContent("plugins/osac.yaml");
    expect(yaml).toContain("osacNicoEnabled: true");
    expect(yaml).toContain("provisioningEnabled: false");
    expect(yaml).toContain("pool: east");
    expect(yaml).toMatch(/osacNicoClientSecret:\s*['"]\*{3}['"]/);
    expect(yaml).not.toContain("wizard-example");
    expect(await wizard.review.getYamlContent("global.yaml")).not.toContain(
      "osacNico",
    );
    await wizard.shell.clickNext();
    await wizard.generate.clickWriteConfiguration();
    await wizard.generate.waitForWriteSuccess();
  });

  test("restores defaults after leaving NICo", async ({ wizard }) => {
    await wizard.osac.selectInventoryBackend("none");
    await wizard.shell.clickNext();
    const yaml = await wizard.review.getYamlContent("plugins/osac.yaml");
    expect(yaml).not.toContain("osacNico");
    expect(yaml).not.toContain("provisioningEnabled");
    expect(yaml).not.toContain("wizard-example");
  });
});
