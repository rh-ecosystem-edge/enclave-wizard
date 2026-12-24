import { expect, test } from "../fixtures/wizard.fixture";
import { configureThroughHub } from "../flows/configure-through-hub.flow";

test.describe("Connected + LVMS scenario", () => {
  test("completes the wizard end-to-end with connected LVMS config", async ({
    wizard,
  }) => {
    await configureThroughHub(wizard, {
      flavors: ["VMaaS"],
      landingZone: { disconnected: false, lzBmcIP: "10.10.50.1" },
      storage: { quayUser: "admin", quayPassword: "quaypass" },
      hubCluster: {
        baseDomain: "connected-lvms.lab.local",
        clusterName: "edge-conn",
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
      },
    });
    await wizard.osac.fill({});
    await wizard.shell.clickNext();
    await wizard.shell.clickNext();
    const yamlContent = await wizard.review.getYamlContent("global.yaml");
    expect(yamlContent).toContain("connected-lvms.lab.local");
    expect(yamlContent).toContain("edge-conn");
    expect(yamlContent).toContain("10.10.50.200");
    await wizard.review.clickValidate();
    expect(await wizard.review.isValidationSuccess()).toBe(true);
    await wizard.shell.clickNext();
  });
});
