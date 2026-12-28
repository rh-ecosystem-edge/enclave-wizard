import { describe, expect, it } from "vitest";
import { buildFinalConfig } from "./buildFinalConfig.ts";
import { toWireConfig } from "./toWireConfig.ts";

// Simulates the full path: UI state -> buildFinalConfig -> ToJSON -> wire JSON
// This is what the PUT /api/v1/config endpoint receives.
function buildWireConfig(configData: Record<string, unknown>) {
  const typed = buildFinalConfig({ configData });
  return toWireConfig(typed) as {
    global: Record<string, unknown> & {
      agent_hosts?: Array<Record<string, unknown>>;
    };
  };
}

describe("buildFinalConfig", () => {
  it("passes through whatever disconnected value is in configData", () => {
    const wireTrue = buildWireConfig({
      global: { disconnected: true, baseDomain: "test.local" },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wireTrue.global.disconnected).toBe(true);

    const wireFalse = buildWireConfig({
      global: { disconnected: false, baseDomain: "test.local" },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wireFalse.global.disconnected).toBe(false);
  });

  it("preserves OSAC fields through the full round-trip", () => {
    const wire = buildWireConfig({
      global: {
        baseDomain: "test.local",
        osacProfilesList: ["caas"],
        osacAapLicenseFile: "/path/to/manifest.zip",
        osacBYODatabase: false,
        osacDnsClass: "dns.route53.dns",
        osacDnsZone: "example.com",
        enabled_plugins: [
          "lvms",
          "trust-manager",
          "rhbk",
          "aap",
          "amq-streams",
          "osac",
        ],
      },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wire.global.osacProfilesList).toEqual(["caas"]);
    expect(wire.global.osacAapLicenseFile).toBe("/path/to/manifest.zip");
    expect(wire.global.osacBYODatabase).toBe(false);
    expect(wire.global.osacDnsClass).toBe("dns.route53.dns");
    expect(wire.global.osacDnsZone).toBe("example.com");
    expect(wire.global.enabled_plugins).toEqual([
      "lvms",
      "trust-manager",
      "rhbk",
      "aap",
      "amq-streams",
      "osac",
    ]);
  });

  it("preserves RHBK fields through the full round-trip", () => {
    const wire = buildWireConfig({
      global: {
        baseDomain: "test.local",
        rhbk_instances: 3,
        rhbk_deploy_database: true,
        rhbk_db_size: "10Gi",
      },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wire.global.rhbk_instances).toBe(3);
    expect(wire.global.rhbk_deploy_database).toBe(true);
    expect(wire.global.rhbk_db_size).toBe("10Gi");
  });

  it("preserves bmcSystemId in agent_hosts", () => {
    const wire = buildWireConfig({
      global: {
        baseDomain: "test.local",
        agent_hosts: [
          {
            name: "cp-0",
            macAddress: "00:00:00:00:00:01",
            ipAddress: "10.0.0.10",
            redfish: "10.0.0.1:8100",
            redfishUser: "admin",
            redfishPassword: "pass",
            rootDisk: "/dev/sda",
            bmcSystemId: "abc-123-uuid",
          },
        ],
      },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wire.global.agent_hosts?.[0]?.bmcSystemId).toBe("abc-123-uuid");
  });

  it("sets default workingDir when not provided", () => {
    const wire = buildWireConfig({
      global: { baseDomain: "test.local" },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wire.global.workingDir).toBe("/home/enclave");
  });

  it("preserves existing workingDir", () => {
    const wire = buildWireConfig({
      global: { baseDomain: "test.local", workingDir: "/custom/path" },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wire.global.workingDir).toBe("/custom/path");
  });

  it("strips wizard-session osacNetboxTokenSource before write", () => {
    const wire = buildWireConfig({
      global: {
        baseDomain: "test.local",
        osacNetboxEnabled: true,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxTokenSource: "plaintext",
        osacNetboxTokenValue: "secret-token",
      },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    });
    expect(wire.global.osacNetboxTokenValue).toBe("secret-token");
    expect(wire.global).not.toHaveProperty("osacNetboxTokenSource");
  });
});

it("serializes NICo credentials, labels and explicit disabled provisioning", () => {
  const global = {
    osacNicoEnabled: true,
    osacNicoUrl: "https://api.example.com",
    osacNicoOrg: "demo",
    osacNicoSiteId: "east",
    osacNicoTokenUrl: "https://auth.example.com/token",
    osacNicoClientId: "osac",
    osacNicoClientSecret: "example",
    osacNicoMachinePoolSelector: { "site.io/rack": "01" },
    osacNetworking: { provisioningEnabled: false, fabricManager: "netris" },
  };
  expect(buildWireConfig({ global }).global).toMatchObject(global);
});
