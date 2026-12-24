import { expect, test } from "../fixtures/wizard.fixture";
import { configureThroughHub } from "../flows/configure-through-hub.flow";

test.describe("Connected + VMaaS + GPU scenario", () => {
  test("configures a connected cluster with VMaaS and GPU passthrough", async ({
    wizard,
  }) => {
    await configureThroughHub(wizard, {
      flavors: ["VMaaS"],
      landingZone: { disconnected: false, lzBmcIP: "192.168.100.1" },
      storage: { quayUser: "admin", quayPassword: "quaypass" },
      hubCluster: {
        baseDomain: "vmaas-gpu.lab.example.com",
        clusterName: "gpu-edge",
        machineNetwork: "192.168.100.0/24",
        apiVIP: "192.168.100.200",
        ingressVIP: "192.168.100.201",
        rendezvousIP: "192.168.100.10",
        defaultDNS: "192.168.100.1",
        defaultGateway: "192.168.100.1",
        defaultPrefix: 24,
        pullSecret: '{"auths":{}}',
        sshPubKey: "ssh-rsa AAAA-gpu-test",
        hosts: [1, 2, 3].map((node) => ({
          name: `gpu-node-0${node}`,
          macAddress: `00:00:00:00:01:0${node}`,
          ipAddress: `192.168.100.1${node}`,
          redfish: "192.168.100.1",
          redfishUser: "admin",
          redfishPassword: "password",
          rootDisk: "/dev/sda",
        })),
      },
    });
    await wizard.osac.fill({});
    await wizard.shell.clickNext();
    await wizard.vmaas.enableGpuPassthrough();
    await wizard.shell.clickNext();
    const globalYaml = await wizard.review.getYamlContent("global.yaml");
    expect(globalYaml).toContain("vmaas-gpu.lab.example.com");
    expect(globalYaml).toContain("cnv");
    expect(globalYaml).not.toContain("gpu-passthrough");
    expect(globalYaml).toContain("nvidia-gpu");
    await wizard.review.clickValidate();
    expect(await wizard.review.isValidationSuccess()).toBe(true);
    await wizard.shell.clickNext();
  });
});
