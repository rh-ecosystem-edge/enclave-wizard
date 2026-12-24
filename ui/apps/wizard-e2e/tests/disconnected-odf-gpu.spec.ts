import yaml from "js-yaml";
import { expect, test } from "../fixtures/wizard.fixture";

test.describe("Disconnected + ODF + GPU scenario", () => {
  test("completes full wizard flow with disconnected, ODF, and GPU enabled", async ({
    page,
    wizard,
  }) => {
    // Disconnected mode is feature-gated; preserve coverage in either state.
    const disconnectedToggle = page.locator("#disconnected-toggle");
    await wizard.shell.goto();
    await wizard.shell.clickGetStarted();
    await wizard.shell.selectFlavor("VMaaS");
    await wizard.shell.clickNext();
    const disconnected = await disconnectedToggle.isEnabled();
    if (!disconnected) await expect(disconnectedToggle).toBeDisabled();
    await wizard.landingZone.fill({ disconnected, lzBmcIP: "172.20.0.1" });
    await wizard.shell.clickNext();
    await wizard.storage.fill({
      storagePlugin: "odf",
      odfExternalConfig: '{"clusterID":"e2e-ceph"}',
      quayUser: "registry-admin",
      quayPassword: "odf-gpu-secret",
      quayBackend: "LocalStorage",
    });
    await wizard.shell.clickNext();
    await wizard.hubCluster.fill({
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
      hosts: [1, 2, 3].map((node) => ({
        name: `gpu-node-0${node}`,
        macAddress: `AA:BB:CC:DD:01:0${node}`,
        ipAddress: `172.20.0.1${node}`,
        redfish: `172.20.0.10${node - 1}`,
        redfishUser: "admin",
        redfishPassword: `redfish0${node}`,
        rootDisk: "/dev/sda",
      })),
    });
    await wizard.shell.clickNext();
    await wizard.osac.fill({});
    await wizard.shell.clickNext();
    await wizard.vmaas.enableGpuPassthrough();
    await wizard.shell.clickNext();

    const globalYaml = await wizard.review.getYamlContent("global.yaml");
    const parsedGlobal = yaml.load(globalYaml) as {
      baseDomain?: string;
      storage_plugin?: string;
      enabled_plugins?: string[];
    };
    expect(parsedGlobal.baseDomain).toBe("odf-gpu.enclave.io");
    expect(parsedGlobal.storage_plugin).toBe("odf");
    expect(parsedGlobal.enabled_plugins).toContain("odf");
    expect(parsedGlobal.enabled_plugins).toContain("nvidia-gpu");
    await wizard.review.clickValidate();
    await wizard.shell.clickNext();
  });
});
