import { describe, expect, it } from "vitest";
import {
  validateOsacBcmFields,
  validateOsacExclusiveInventoryBackend,
  validateOsacInventoryBackends,
  validateOsacMetal3Fields,
  validateOsacNetboxFields,
} from "./osacBcmValidation.ts";

describe("validateOsacBcmFields", () => {
  it("returns no errors when BCM is disabled", () => {
    expect(validateOsacBcmFields({ osacBcmEnabled: false }, true)).toEqual([]);
  });

  it("requires BCM connection fields when enabled", () => {
    const errors = validateOsacBcmFields({ osacBcmEnabled: true }, true);
    expect(errors.map((e) => e.path)).toEqual([
      "global.osacBcmUrl",
      "global.osacBcmCert",
      "global.osacBcmKey",
      "global.osacBcmBmhNamespace",
    ]);
  });

  it("validates https URL prefix", () => {
    const errors = validateOsacBcmFields(
      {
        osacBcmEnabled: true,
        osacBcmUrl: "http://bcm:8081",
        osacBcmCert: "cert",
        osacBcmKey: "key",
        osacBcmBmhNamespace: "openshift-machine-api",
      },
      true,
    );
    expect(errors.some((e) => e.path === "global.osacBcmUrl")).toBe(true);
  });
});

describe("validateOsacMetal3Fields", () => {
  it("returns no errors when Metal3 is disabled", () => {
    expect(
      validateOsacMetal3Fields({ osacMetal3Enabled: false }, true),
    ).toEqual([]);
  });

  it("requires namespace when enabled", () => {
    const errors = validateOsacMetal3Fields({ osacMetal3Enabled: true }, true);
    expect(errors.map((e) => e.path)).toEqual(["global.osacMetal3Namespace"]);
  });

  it("skips checks when showValidation is false (UI-only gate)", () => {
    expect(
      validateOsacMetal3Fields({ osacMetal3Enabled: true }, false),
    ).toEqual([]);
  });
});

describe("validateOsacNetboxFields", () => {
  const baseNetbox = {
    osacNetboxEnabled: true,
    osacProfilesList: ["bmaas"],
  };

  it("returns no errors when NetBox is disabled", () => {
    expect(
      validateOsacNetboxFields({ osacNetboxEnabled: false }, true),
    ).toEqual([]);
  });

  it("requires URL and BMH namespace when enabled", () => {
    const errors = validateOsacNetboxFields({ ...baseNetbox }, true);
    expect(errors.map((e) => e.path)).toEqual([
      "global.osacNetboxUrl",
      "global.osacNetboxBmhNamespace",
    ]);
  });

  it("rejects HTTP URL when allowInsecureHTTP is unset", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "HTTP://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
      },
      true,
    );
    expect(errors.some((e) => e.path === "global.osacNetboxUrl")).toBe(true);
  });

  it("accepts case-insensitive HTTPS without allow flag", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "HTTPS://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
      },
      true,
    );
    expect(errors).toEqual([]);
  });

  it("accepts http URL when allowInsecureHTTP is true", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "http://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxAllowInsecureHTTP: true,
      },
      true,
    );
    expect(errors).toEqual([]);
  });

  it("validates token Secret key pattern when non-empty", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxTokenSecretKey: "bad key!",
      },
      true,
    );
    expect(errors.map((e) => e.path)).toContain(
      "global.osacNetboxTokenSecretKey",
    );
  });

  it("rejects plaintext token and Secret name/key together (XOR)", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxTokenValue: "plaintext-token",
        osacNetboxTokenSecret: "osac-netbox-token",
        osacNetboxTokenSecretKey: "token",
      },
      true,
    );
    expect(errors.map((e) => e.path)).toContain("global.osacNetboxTokenValue");
  });

  it("allows Secret path with name/key and no plaintext token", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxTokenSecret: "osac-netbox-token",
        osacNetboxTokenSecretKey: "token",
      },
      true,
    );
    expect(errors).toEqual([]);
  });

  it("allows plaintext token source with token value only", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxTokenSource: "plaintext",
        osacNetboxTokenValue: "plaintext-token",
      },
      true,
    );
    expect(errors).toEqual([]);
  });

  it("requires plaintext token when token source is plaintext", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxTokenSource: "plaintext",
      },
      true,
    );
    expect(errors).toEqual([
      {
        path: "global.osacNetboxTokenValue",
        label: "NetBox API token",
        message: "API token is required when using a plaintext token",
      },
    ]);
  });

  it("allows Secret path with omitted name/key (chart defaults)", () => {
    const errors = validateOsacNetboxFields(
      {
        ...baseNetbox,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacNetboxTokenSource: "secret",
      },
      true,
    );
    expect(errors).toEqual([]);
  });

  it("errors when bmaas is missing from profiles", () => {
    const errors = validateOsacNetboxFields(
      {
        osacNetboxEnabled: true,
        osacNetboxUrl: "https://netbox.example",
        osacNetboxBmhNamespace: "openshift-machine-api",
        osacProfilesList: ["vmaas"],
      },
      true,
    );
    expect(errors.map((e) => e.path)).toContain("global.osacProfilesList");
  });
});

describe("validateOsacExclusiveInventoryBackend", () => {
  it("errors when more than one backend is enabled", () => {
    const errors = validateOsacExclusiveInventoryBackend({
      osacBcmEnabled: true,
      osacNetboxEnabled: true,
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]?.path).toBe("global.osacBcmEnabled");
  });

  it("allows a single backend", () => {
    expect(
      validateOsacExclusiveInventoryBackend({ osacNetboxEnabled: true }),
    ).toEqual([]);
  });
});

describe("validateOsacInventoryBackends", () => {
  it("requires Metal3 namespace on navigation even when UI has not shown errors yet", () => {
    const errors = validateOsacInventoryBackends({
      osacMetal3Enabled: true,
      osacAapLicenseFile: "/manifest.zip",
    });
    expect(errors.map((e) => e.path)).toContain("global.osacMetal3Namespace");
  });

  it("requires BCM fields when BCM is enabled", () => {
    const errors = validateOsacInventoryBackends({ osacBcmEnabled: true });
    expect(errors.map((e) => e.path)).toEqual([
      "global.osacBcmUrl",
      "global.osacBcmCert",
      "global.osacBcmKey",
      "global.osacBcmBmhNamespace",
    ]);
  });

  it("includes NetBox required fields when NetBox is enabled", () => {
    const errors = validateOsacInventoryBackends({
      osacNetboxEnabled: true,
      osacProfilesList: ["bmaas"],
    });
    expect(errors.map((e) => e.path)).toEqual([
      "global.osacNetboxUrl",
      "global.osacNetboxBmhNamespace",
    ]);
  });

  it("blocks Continue when plaintext token source has an empty token", () => {
    const errors = validateOsacInventoryBackends({
      osacNetboxEnabled: true,
      osacProfilesList: ["bmaas"],
      osacNetboxUrl: "https://netbox.example",
      osacNetboxBmhNamespace: "openshift-machine-api",
      osacNetboxTokenSource: "plaintext",
    });
    expect(errors.map((e) => e.path)).toContain("global.osacNetboxTokenValue");
  });

  it("surfaces multi-enable before field checks", () => {
    const errors = validateOsacInventoryBackends({
      osacBcmEnabled: true,
      osacMetal3Enabled: true,
      osacNetboxEnabled: true,
      osacProfilesList: ["bmaas"],
    });
    expect(errors[0]?.message).toMatch(/Only one inventory backend/);
  });
});

describe("NICo inventory", () => {
  const config = {
    osacProfilesList: ["bmaas"],
    osacNetworking: { provisioningEnabled: false, fabricManager: "netris" },
    osacNicoEnabled: true,
    osacNicoUrl: "https://api.example.com",
    osacNicoOrg: "demo",
    osacNicoTokenUrl: "https://auth.example.com/token",
    osacNicoClientId: "osac",
    osacNicoClientSecret: "example",
    osacNicoMachinePoolSelector: { pool: "east" },
  };

  it("allows an optional site and does not require Netris credentials", () => {
    expect(validateOsacInventoryBackends(config)).toEqual([]);
    expect(validateOsacInventoryBackends({ osacNicoEnabled: false })).toEqual(
      [],
    );
  });

  it.each([
    ["osacNicoTokenUrl", "http://auth.example.com"],
    ["osacNicoClientSecret", ""],
    ["osacNicoMachinePoolSelector", {}],
    ["osacNicoMachinePoolSelector", { pool: 1 }],
    ["osacNicoMachinePoolSelector", ["east"]],
    ["osacNetworking", { provisioningEnabled: true }],
    ["osacNetworking", { provisioningEnabled: false, netris: {} }],
    ["osacProfilesList", ["caas"]],
  ] as const)("reports invalid %s", (field, value) => {
    const errors = validateOsacInventoryBackends({ ...config, [field]: value });
    expect(errors.map((e) => e.path)).toEqual([`global.${field}`]);
  });

  it("rejects two inventory providers when loading a saved file", () => {
    expect(
      validateOsacExclusiveInventoryBackend({
        ...config,
        osacBcmEnabled: true,
      }),
    ).toHaveLength(1);
  });
});
