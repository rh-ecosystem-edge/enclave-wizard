import { describe, expect, it } from "vitest";
import {
  extractPluginConfig,
  OSAC_PLUGIN_KEYS,
  redactOsacPluginForReview,
  stripPluginKeys,
} from "./ReviewStep.tsx";

describe("Review YAML split for OSAC DNS fields", () => {
  const globalData = {
    baseDomain: "test.local",
    osacProfilesList: ["caas"],
    osacDnsClass: "dns.route53.dns",
    osacDnsZone: "example.com",
  };

  it("includes DNS fields in plugins/osac.yaml", () => {
    const osac = extractPluginConfig(globalData, OSAC_PLUGIN_KEYS);
    expect(osac).toMatchObject({
      osacProfilesList: ["caas"],
      osacDnsClass: "dns.route53.dns",
      osacDnsZone: "example.com",
    });
  });

  it("strips DNS fields from global.yaml", () => {
    const stripped = stripPluginKeys(globalData);
    expect(stripped).not.toHaveProperty("osacDnsClass");
    expect(stripped).not.toHaveProperty("osacDnsZone");
    expect(stripped).not.toHaveProperty("osacProfilesList");
    expect(stripped.baseDomain).toBe("test.local");
  });
});

describe("NetBox Review redaction vs persist", () => {
  const token = "super-secret-netbox-token";
  const globalData = {
    osacProfilesList: ["bmaas"],
    osacNetboxEnabled: true,
    osacNetboxUrl: "https://netbox.example.com",
    osacNetboxBmhNamespace: "openshift-machine-api",
    osacNetboxTokenValue: token,
  };

  it("includes all NetBox keys in OSAC_PLUGIN_KEYS", () => {
    for (const key of [
      "osacNetboxEnabled",
      "osacNetboxUrl",
      "osacNetboxBmhNamespace",
      "osacNetboxTokenSecret",
      "osacNetboxTokenSecretKey",
      "osacNetboxTokenValue",
      "osacNetboxCaCert",
      "osacNetboxCaSecret",
      "osacNetboxAllowInsecureHTTP",
    ]) {
      expect(OSAC_PLUGIN_KEYS).toContain(key);
    }
    expect(OSAC_PLUGIN_KEYS).not.toContain("osacNetboxHostClass");
  });

  it("persist extract keeps the raw token", () => {
    const persist = extractPluginConfig(globalData, OSAC_PLUGIN_KEYS);
    expect(persist?.osacNetboxTokenValue).toBe(token);
  });

  it("redacted Review clone uses *** and does not mutate persist", () => {
    const persist = extractPluginConfig(globalData, OSAC_PLUGIN_KEYS);
    expect(persist).not.toBeNull();
    if (!persist) return;
    const redacted = redactOsacPluginForReview(persist);
    expect(redacted.osacNetboxTokenValue).toBe("***");
    expect(persist.osacNetboxTokenValue).toBe(token);
    expect(redacted).not.toBe(persist);
  });
});

it("keeps the NICo secret in the plugin and redacts every review copy", () => {
  const config = {
    osacNicoEnabled: true,
    osacNicoClientSecret: "example",
    osacNicoMachinePoolSelector: { pool: "east" },
    osacNetworking: { provisioningEnabled: false },
  };
  const plugin = extractPluginConfig(config, OSAC_PLUGIN_KEYS);
  expect(plugin).toEqual(config);
  expect(stripPluginKeys(config)).toEqual({});
  if (!plugin) throw new Error("Missing NICo settings");
  expect(redactOsacPluginForReview(plugin)).toEqual({
    ...config,
    osacNicoClientSecret: "***",
  });
  expect(plugin.osacNicoClientSecret).toBe("example");
});
