import { expect, test } from "../fixtures/wizard.fixture";
import { configureThroughHub } from "../flows/configure-through-hub.flow";

const provisionScenario = {
  flavors: ["VMaaS"],
  landingZone: { disconnected: false, lzBmcIP: "10.0.0.1" },
  storage: { quayUser: "admin", quayPassword: "quaypass" },
  hubCluster: {
    baseDomain: "provision-test.local",
    clusterName: "prov-cl",
    machineNetwork: "10.0.0.0/24",
    apiVIP: "10.0.0.10",
    ingressVIP: "10.0.0.11",
    rendezvousIP: "10.0.0.12",
    defaultDNS: "10.0.0.1",
    defaultGateway: "10.0.0.1",
    defaultPrefix: 24,
    pullSecret: '{"auths":{}}',
    sshPubKey: "ssh-ed25519 AAAA fake-key",
    hosts: [0, 1, 2].map((node) => ({
      name: `node-${node}`,
      macAddress: `AA:BB:CC:DD:EE:0${node}`,
      ipAddress: `10.0.0.2${node}`,
      redfish: `10.0.0.10${node}`,
      redfishUser: "admin",
      redfishPassword: "password",
      rootDisk: "/dev/sda",
    })),
  },
};

async function reachReview(wizard: Parameters<typeof configureThroughHub>[0]) {
  await configureThroughHub(wizard, provisionScenario);
  await wizard.osac.fill({});
  await wizard.shell.clickNext();
  await wizard.shell.clickNext();
}

test.describe("Provision flow", () => {
  test("full wizard flow ending at deploy step", async ({ wizard }) => {
    await reachReview(wizard);
    await wizard.review.clickValidate();
    expect(await wizard.review.isValidationSuccess()).toBe(true);
    await wizard.shell.clickNext();
  });

  test("config can be downloaded from review step", async ({ wizard }) => {
    await reachReview(wizard);
    const tabContent = await wizard.review.getYamlContent("global.yaml");
    expect(tabContent).toContain("provision-test.local");
    expect(tabContent).toContain("prov-cl");
  });
});
